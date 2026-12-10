// Ice Dodo Mod Menu - Pathfinder (macro generator).
//
// Uses the game itself as the simulator: it freezes the live loop, then steps the game's own
// per-frame logic (objects, player, physics) without rendering, so moving platforms, cones,
// killers, jump pads and drift pads are all handled by the real engine.
//
//   1. scan     - classify the scene (ground boxes, cones, killers, finish, pads)
//   2. field    - rasterise the walkable surfaces into a grid (moving platforms are sampled over
//                 time) and run Dijkstra from the finish with penalties around hazards -> a guide path
//   3. drive    - a pure-pursuit controller steers along the guide path inside the simulator
//   4. repair   - when the simulated run dies, rewind to an earlier snapshot and search short input
//                 segments (lateral offsets, hard turns, jumps) until the run survives past the hazard
//   5. verify   - the finished input log is replayed from a fresh start; it is saved as a macro
//
// Nothing here touches the network. The generated macro is played back with the normal macro player,
// which counts as a hack (Auto Safe Mode blocks saving while it plays).
(function () {
  "use strict";
  var I = window.__modmenuInternals;
  if (!I) return;

  var plan = { state: "idle", msg: "", pct: 0 };
  window.__iceDodoPlan = plan;
  var cancelled = false;

  function setStatus(state, msg, pct) {
    plan.state = state; plan.msg = msg; if (pct != null) plan.pct = pct;
    try { I.beat(true); } catch (e) {}
  }
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function W() { return I.gameWorld(); }

  // =============================================================== simulator
  var simEnd = function () { return window.__iceDodoSimEnd || null; };
  var savedRandom = null, savedSound = null;

  function simOn() {
    window.__iceDodoSim = true;
    window.__iceDodoSimEnd = null;
    I.fs.frozen = true;
    savedRandom = Math.random;
    Math.random = function () { return 0.5; };          // collision checks are never randomly skipped
    try {
      var sm = window.soundManager;
      if (sm && sm.beginSoundPlayer && !savedSound) { savedSound = sm.beginSoundPlayer; sm.beginSoundPlayer = function () { return Promise.resolve(); }; }
    } catch (e) {}
  }
  function simOff() {
    window.__iceDodoSim = false;
    window.__iceDodoSimEnd = null;
    if (savedRandom) { Math.random = savedRandom; savedRandom = null; }
    try { if (savedSound && window.soundManager) window.soundManager.beginSoundPlayer = savedSound; } catch (e) {}
    savedSound = null;
  }

  function tick(mask) {
    var w = W(), km = w.keysManager;
    km.recomputeControlsDict();
    var c = km.controlsDict;
    c.isLeftPressed = !!(mask & 1); c.isRightPressed = !!(mask & 2);
    c.isUpPressed = !!(mask & 4);   c.isDownPressed = !!(mask & 8);
    w.objectManager.onFrame();
    w.playerManager.onFrame();
    w.cannonManager.onFrame();
  }
  // the same tick without the physics step: enough to move scripted platforms around
  function tickLite() {
    var w = W(), km = w.keysManager;
    km.recomputeControlsDict();
    w.objectManager.onFrame();
    w.playerManager.onFrame();
    window.__iceDodoSimEnd = null;
  }

  // ---- snapshots. State = frame counter, player, camera/game globals, every game manager (deeply),
  // the map script, the transform of every moving mesh, and every physics body.
  var dynMeshes = null;       // meshes that move on their own (null = snapshot all)
  var visited = null;
  function deepFields(o, depth, seen) {
    var out = {};
    if (!o || typeof o !== "object") return out;
    Object.keys(o).forEach(function (k) {
      if (k === "world" || k === "playerManager" || k === "objectManager" || k === "parent") return;
      var v; try { v = o[k]; } catch (e) { return; }
      var t = typeof v;
      if (t === "number" || t === "boolean" || t === "string" || v === null) out[k] = { v: v };
      else if (v && t === "object") {
        var cn = v.constructor && v.constructor.name;
        if (v.getClassName && /Vector|Quaternion|Color/.test(v.getClassName()) && v.clone) out[k] = { c: v.clone() };
        else if (Array.isArray(v)) { if (v.length <= 64 && v.every(function (n) { return typeof n === "number"; })) out[k] = { a: v.slice() }; }
        else if (depth > 0 && /^F[A-Z]/.test(cn || "") && !seen.has(v)) { seen.add(v); out[k] = { o: v, f: deepFields(v, depth - 1, seen) }; }
      }
    });
    return out;
  }
  function restoreDeep(o, snap) {
    Object.keys(snap).forEach(function (k) {
      var e = snap[k];
      try {
        if ("v" in e) { if (o[k] !== e.v) o[k] = e.v; }
        else if ("c" in e) { if (o[k] && o[k].copyFrom) o[k].copyFrom(e.c); else o[k] = e.c.clone(); }
        else if ("a" in e) { var a = o[k]; if (Array.isArray(a)) { a.length = 0; Array.prototype.push.apply(a, e.a); } else o[k] = e.a.slice(); }
        else if ("o" in e) restoreDeep(e.o, e.f);
      } catch (err) {}
    });
  }
  function bodyList() {
    var out = [], ms = window.scene.meshes;
    for (var i = 0; i < ms.length; i++) {
      var imp = ms[i].legacyPhysicsImpostor;
      if (imp && imp.physicsBody) out.push([ms[i], imp]);
    }
    return out;
  }
  var bodies = null;
  // Planning only: static colliders don't need their mesh<->body sync run on every physics substep.
  // The map is rebuilt by the final restart, which brings the listeners back.
  function lean(moverNames) {
    var cw = W().cannonManager._physicsEngine.getPhysicsPlugin().world, n = 0;
    bodyList().forEach(function (e) {
      var m = e[0], imp = e[1];
      if (m === window.player || moverNames.has(m.name) || !(imp.mass === 0 || imp.getParam("mass") === 0)) return;
      try { cw.removeEventListener("preStep", imp.beforeStep); cw.removeEventListener("postStep", imp.afterStep); n++; } catch (e2) {}
    });
    return n;
  }
  function snap() {
    var w = W(), pm = w.playerManager, p = window.player;
    var s = { win: {}, mesh: [], body: [] };
    I.WIN_KEYS.forEach(function (k) { if (typeof window[k] === "number" || typeof window[k] === "boolean") s.win[k] = window[k]; });
    s.alive = window.alive;
    var seen = new Set([w]);
    s.mgr = [window.map, pm, w.objectManager.movementManager, w.objectManager.killerManager].map(function (o) { return [o, deepFields(o, 3, seen)]; });
    var list = dynMeshes || window.scene.meshes;
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      s.mesh.push([m, m.position.x, m.position.y, m.position.z,
        m.rotation ? m.rotation.x : 0, m.rotation ? m.rotation.y : 0, m.rotation ? m.rotation.z : 0,
        m.rotationQuaternion ? m.rotationQuaternion.clone() : null, m.scaling.x, m.scaling.y, m.scaling.z, m.isEnabled(false), m.isVisible,
        m.cannonQuaternion ? m.cannonQuaternion.clone() : null]);
    }
    for (var j = 0; j < bodies.length; j++) {
      var b = bodies[j][1].physicsBody;
      s.body.push([b, b.position.x, b.position.y, b.position.z, b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w,
        b.velocity.x, b.velocity.y, b.velocity.z, b.angularVelocity.x, b.angularVelocity.y, b.angularVelocity.z,
        b.previousPosition.x, b.previousPosition.y, b.previousPosition.z, b.sleepState, b.timeLastSleepy]);
    }
    var cw = w.cannonManager._physicsEngine.getPhysicsPlugin().world;
    s.cw = { time: cw.time, step: cw.stepnumber, acc: cw.accumulator, g: [cw.gravity.x, cw.gravity.y, cw.gravity.z] };
    s.pe = w.cannonManager._physicsEngine._currentTime;
    return s;
  }
  function restore(s) {
    var w = W();
    for (var i = 0; i < s.mesh.length; i++) {
      var r = s.mesh[i], m = r[0];
      m.position.set(r[1], r[2], r[3]);
      if (m.rotation) m.rotation.set(r[4], r[5], r[6]);
      if (r[7]) { if (m.rotationQuaternion) m.rotationQuaternion.copyFrom(r[7]); else m.rotationQuaternion = r[7].clone(); } else if (m.rotationQuaternion) m.rotationQuaternion = null;
      m.scaling.set(r[8], r[9], r[10]);
      if (m.isEnabled(false) !== r[11]) m.setEnabled(r[11]);
      if (m.isVisible !== r[12]) m.isVisible = r[12];
      if (r[13]) { if (m.cannonQuaternion) m.cannonQuaternion.copyFrom(r[13]); else m.cannonQuaternion = r[13].clone(); }
    }
    for (var k = 0; k < s.mgr.length; k++) restoreDeep(s.mgr[k][0], s.mgr[k][1]);
    Object.keys(s.win).forEach(function (key) { window[key] = s.win[key]; });
    for (var j = 0; j < s.body.length; j++) {
      var q = s.body[j], b = q[0];
      b.position.set(q[1], q[2], q[3]); b.quaternion.set(q[4], q[5], q[6], q[7]);
      b.velocity.set(q[8], q[9], q[10]); b.angularVelocity.set(q[11], q[12], q[13]);
      b.previousPosition.set(q[14], q[15], q[16]);
      if (b.interpolatedPosition) b.interpolatedPosition.set(q[1], q[2], q[3]);
      b.sleepState = q[17]; b.timeLastSleepy = q[18];
      b.force.set(0, 0, 0); b.torque.set(0, 0, 0);
    }
    var cw = w.cannonManager._physicsEngine.getPhysicsPlugin().world;
    cw.time = s.cw.time; cw.stepnumber = s.cw.step; cw.accumulator = s.cw.acc; cw.gravity.set(s.cw.g[0], s.cw.g[1], s.cw.g[2]);
    w.cannonManager._physicsEngine._currentTime = s.pe;
    window.alive = s.alive;
    window.__iceDodoSimEnd = null;
  }

  // =============================================================== scene scan
  var BOXH = 0.0;
  function pos(m) { var p = m.getAbsolutePosition ? m.getAbsolutePosition() : m.position; return [p.x, p.y, p.z]; }
  function worldBox(m) {
    m.computeWorldMatrix(true);
    var bb = m.getBoundingInfo().boundingBox;
    return { min: bb.minimumWorld.clone(), max: bb.maximumWorld.clone() };
  }

  function scan() {
    var w = W(), sc = window.scene, player = window.player;
    var info = { ground: [], killers: [], cones: [], endings: [], pads: [], drift: [], hitbox: 1 };
    info.hitbox = 2 - w.globalManager.accelerationConstant;
    var killerMeshes = new Set();
    try {
      var kd = w.objectManager.killerManager.meshIdToListenerIdDict || {};
      Object.keys(kd).forEach(function (id) { var m = sc.getMeshById(id); if (m) killerMeshes.add(m); });
    } catch (e) {}
    killerMeshes.forEach(function (m) { info.killers.push({ mesh: m, box: worldBox(m) }); });
    (window.cones || []).slice(0, w.objectManager.getShapeCount("C")).forEach(function (m) { info.cones.push(pos(m)); });
    (window.endings || []).forEach(function (m) { if (m) info.endings.push({ pos: pos(m), mesh: m }); });
    (window.jumppads || []).forEach(function (m) { if (m) info.pads.push({ pos: pos(m), mesh: m }); });
    (window.driftPads || []).forEach(function (m) { if (m) info.drift.push(pos(m)); });
    var coneSet = new Set(window.cones || []);      // everything else with a collider can be stood on
    for (var i = 0; i < sc.meshes.length; i++) {
      var m = sc.meshes[i];
      if (m === player || killerMeshes.has(m) || coneSet.has(m)) continue;
      var imp = m.legacyPhysicsImpostor;
      if (!imp || !imp.physicsBody) continue;
      if (!m.isEnabled(false) || m.getTotalVertices() === 0) continue;
      info.ground.push(m);
    }
    var pb = worldBox(player);
    info.playerSize = Math.max(pb.max.x - pb.min.x, pb.max.z - pb.min.z) / 2;
    return info;
  }

  // =============================================================== distance field
  function Heap() { this.k = []; this.v = []; }
  Heap.prototype.push = function (key, val) {
    var k = this.k, v = this.v, i = k.length; k.push(key); v.push(val);
    while (i > 0) { var p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; }
    k[i] = key; v[i] = val;
  };
  Heap.prototype.pop = function () {
    var k = this.k, v = this.v, n = k.length; if (!n) return null;
    var rk = k[0], rv = v[0], lk = k.pop(), lv = v.pop(); n--;
    if (n > 0) {
      var i = 0;
      for (;;) {
        var c = 2 * i + 1; if (c >= n) break;
        if (c + 1 < n && k[c + 1] < k[c]) c++;
        if (k[c] >= lk) break;
        k[i] = k[c]; v[i] = v[c]; i = c;
      }
      k[i] = lk; v[i] = lv;
    }
    return [rk, rv];
  };

  // top-surface height of a (possibly rotated) box mesh at world x,z, or null
  function topAt(m, X, Z, M, bmin, bmax) {
    var ly = bmax.y;
    var det = M[0] * M[10] - M[8] * M[2];
    if (Math.abs(det) < 1e-9) return null;
    var rx = X - ly * M[4] - M[12], rz = Z - ly * M[6] - M[14];
    var lx = (rx * M[10] - M[8] * rz) / det, lz = (M[0] * rz - M[2] * rx) / det;
    if (lx < bmin.x - 1e-4 || lx > bmax.x + 1e-4 || lz < bmin.z - 1e-4 || lz > bmax.z + 1e-4) return null;
    return lx * M[1] + ly * M[5] + lz * M[9] + M[13];
  }

  function Field(info, spawn) {
    var bmin = [1e9, 1e9], bmax = [-1e9, -1e9];
    function grow(x, z) { if (x < bmin[0]) bmin[0] = x; if (z < bmin[1]) bmin[1] = z; if (x > bmax[0]) bmax[0] = x; if (z > bmax[1]) bmax[1] = z; }
    info.ground.forEach(function (m) { var b = worldBox(m); grow(b.min.x, b.min.z); grow(b.max.x, b.max.z); });
    grow(spawn[0], spawn[2]);
    info.endings.forEach(function (e) { grow(e.pos[0], e.pos[2]); });
    var pad = 8;
    this.x0 = bmin[0] - pad; this.z0 = bmin[1] - pad;
    var wd = bmax[0] - bmin[0] + 2 * pad, hd = bmax[1] - bmin[1] + 2 * pad;
    var cell = 2;
    while ((wd / cell) * (hd / cell) > 250000) cell *= 1.5;
    this.cell = cell; this.nx = Math.ceil(wd / cell); this.nz = Math.ceil(hd / cell);
    this.layers = new Array(this.nx * this.nz);     // per cell: sorted array of surface heights
    this.hazard = new Float32Array(this.nx * this.nz);
    this.info = info;
  }
  Field.prototype.idx = function (x, z) {
    var ix = Math.floor((x - this.x0) / this.cell), iz = Math.floor((z - this.z0) / this.cell);
    if (ix < 0 || iz < 0 || ix >= this.nx || iz >= this.nz) return -1;
    return iz * this.nx + ix;
  };
  Field.prototype.addMesh = function (m) {
    m.computeWorldMatrix(true);
    var M = m.getWorldMatrix().m, bi = m.getBoundingInfo().boundingBox, wb = bi;
    var bmin = bi.minimum, bmax = bi.maximum;
    var minx = wb.minimumWorld.x, maxx = wb.maximumWorld.x, minz = wb.minimumWorld.z, maxz = wb.maximumWorld.z;
    var c = this.cell, ix0 = Math.max(0, Math.floor((minx - this.x0) / c)), ix1 = Math.min(this.nx - 1, Math.floor((maxx - this.x0) / c));
    var iz0 = Math.max(0, Math.floor((minz - this.z0) / c)), iz1 = Math.min(this.nz - 1, Math.floor((maxz - this.z0) / c));
    for (var iz = iz0; iz <= iz1; iz++) for (var ix = ix0; ix <= ix1; ix++) {
      var X = this.x0 + (ix + 0.5) * c, Z = this.z0 + (iz + 0.5) * c;
      var y = topAt(m, X, Z, M, bmin, bmax);
      if (y == null) continue;
      var id = iz * this.nx + ix, L = this.layers[id];
      if (!L) { this.layers[id] = [y]; continue; }
      var dup = false;
      for (var k = 0; k < L.length; k++) if (Math.abs(L[k] - y) < 0.35) { dup = true; break; }
      if (!dup && L.length < 4) { L.push(y); L.sort(function (a, b) { return a - b; }); }
    }
  };
  Field.prototype.markHazards = function () {
    var self = this, c = this.cell;
    function stamp(x, z, r, cost) {
      var i0 = Math.floor((x - r - self.x0) / c), i1 = Math.floor((x + r - self.x0) / c);
      var j0 = Math.floor((z - r - self.z0) / c), j1 = Math.floor((z + r - self.z0) / c);
      for (var j = Math.max(0, j0); j <= Math.min(self.nz - 1, j1); j++) for (var i = Math.max(0, i0); i <= Math.min(self.nx - 1, i1); i++) {
        var cx = self.x0 + (i + 0.5) * c, cz = self.z0 + (j + 0.5) * c;
        if (Math.hypot(cx - x, cz - z) <= r) { var id = j * self.nx + i; if (self.hazard[id] < cost) self.hazard[id] = cost; }
      }
    }
    var hb = this.info.hitbox, coneR = 0.5 * hb + this.info.playerSize + 2.0;
    this.info.cones.forEach(function (p) { stamp(p[0], p[2], coneR, 120); });
    this.info.killers.forEach(function (k) {
      var cx = (k.box.min.x + k.box.max.x) / 2, cz = (k.box.min.z + k.box.max.z) / 2;
      var r = Math.hypot(k.box.max.x - k.box.min.x, k.box.max.z - k.box.min.z) / 2 + 1.5;
      stamp(cx, cz, r, 120);
    });
  };
  // Dijkstra from the finish over (cell, layer) nodes.  Returns a function dist(x,y,z) and the guide path.
  Field.prototype.solve = function (spawn) {
    var self = this, nx = this.nx, nz = this.nz, cell = this.cell;
    var K = 4, N = nx * nz * K;
    var dist = new Float64Array(N).fill(Infinity), next = new Int32Array(N).fill(-1);
    var heap = new Heap();
    var layers = this.layers;
    function nodeAt(id, y, slack) {      // layer index closest to y (not far above it)
      var L = layers[id]; if (!L) return -1;
      var best = -1, bd = 1e9;
      for (var k = 0; k < L.length; k++) { var d = Math.abs(L[k] - y); if (L[k] <= y + slack && d < bd) { bd = d; best = k; } }
      if (best < 0) for (var k2 = 0; k2 < L.length; k2++) { var d2 = Math.abs(L[k2] - y); if (d2 < bd) { bd = d2; best = k2; } }
      return best < 0 ? -1 : id * K + best;
    }
    this.nodeAt = nodeAt;
    var goals = 0, hb = this.info.hitbox;
    this.info.endings.forEach(function (e) {
      var r = 1.2 * hb, c0 = self.idx(e.pos[0], e.pos[2]);
      var i0 = Math.floor((e.pos[0] - r - self.x0) / cell), i1 = Math.floor((e.pos[0] + r - self.x0) / cell);
      var j0 = Math.floor((e.pos[2] - r - self.z0) / cell), j1 = Math.floor((e.pos[2] + r - self.z0) / cell);
      for (var j = Math.max(0, j0); j <= Math.min(nz - 1, j1); j++) for (var i = Math.max(0, i0); i <= Math.min(nx - 1, i1); i++) {
        var n = nodeAt(j * nx + i, e.pos[1], 3);
        if (n >= 0) { dist[n] = 0; heap.push(0, n); goals++; }
      }
      if (c0 >= 0 && !goals) { /* finish floats over nothing: fall through to the euclid fallback */ }
    });
    this.goals = goals;
    if (!goals) return false;
    var offs = [];
    var R = 3;
    for (var dz = -R; dz <= R; dz++) for (var dx = -R; dx <= R; dx++) if (dx || dz) offs.push([dx, dz, Math.hypot(dx, dz)]);
    var guard = 0;
    for (var it = heap.pop(); it; it = heap.pop()) {
      if (++guard > 6e6) break;
      var d0 = it[0], n0 = it[1];
      if (d0 > dist[n0]) continue;
      var id0 = (n0 / K) | 0, k0 = n0 - id0 * K, h0 = layers[id0][k0];
      var ix0 = id0 % nx, iz0 = (id0 / nx) | 0;
      for (var o = 0; o < offs.length; o++) {
        var ox = offs[o][0], oz = offs[o][1], dd = offs[o][2];
        var ix = ix0 + ox, iz = iz0 + oz;
        if (ix < 0 || iz < 0 || ix >= nx || iz >= nz) continue;
        var id = iz * nx + ix, L = layers[id]; if (!L) continue;
        var walk = dd < 1.5;
        for (var k = 0; k < L.length; k++) {
          var dh = h0 - L[k];             // moving from neighbour (L[k]) toward n0: neighbour height - ... cost of the move neighbour -> n0
          // the agent moves from the neighbour node to n0: climbs (h0 - L[k]) if positive
          var climb = h0 - L[k];
          var cost;
          if (walk && climb <= 1.6 && climb >= -9) cost = dd * cell * (1 + 0.02 * self.hazard[id]) + (self.hazard[id]) * 0.6 + (climb < 0 ? -climb * 0.5 : 0);
          else if (!walk && climb <= 2.5 && climb >= -12) cost = dd * cell * 3 + 8 + self.hazard[id] * 0.6;   // jump / gap edge
          else continue;
          cost += self.hazard[id0] * 0.2;
          var nd = d0 + cost, nn = id * K + k;
          if (nd < dist[nn]) { dist[nn] = nd; next[nn] = n0; heap.push(nd, nn); }
        }
      }
    }
    this.dist = dist; this.next = next; this.K = K;
    // guide path from the spawn
    var sn = nodeAt(this.idx(spawn[0], spawn[2]), spawn[1], 1.5);
    if (sn < 0 || !isFinite(dist[sn])) {
      // spawn not on a known surface: search the closest reachable node
      var bestN = -1, bestD = 1e9, sx = spawn[0], sz = spawn[2];
      for (var id2 = 0; id2 < nx * nz; id2++) {
        var L2 = layers[id2]; if (!L2) continue;
        var cx = this.x0 + ((id2 % nx) + 0.5) * cell, cz = this.z0 + (((id2 / nx) | 0) + 0.5) * cell;
        var dd2 = Math.hypot(cx - sx, cz - sz); if (dd2 > 12 || dd2 >= bestD) continue;
        for (var k3 = 0; k3 < L2.length; k3++) if (isFinite(dist[id2 * K + k3])) { bestN = id2 * K + k3; bestD = dd2; break; }
      }
      sn = bestN;
    }
    if (sn < 0) return false;
    var path = [], cur = sn, safety = 0;
    while (cur >= 0 && safety++ < 20000) {
      var cid = (cur / K) | 0, ck = cur - cid * K;
      path.push([this.x0 + ((cid % nx) + 0.5) * cell, layers[cid][ck], this.z0 + (((cid / nx) | 0) + 0.5) * cell]);
      if (dist[cur] === 0) break;
      cur = next[cur];
    }
    this.path = path;
    this.reachable = path.length > 1 && dist[sn] < 1e8;
    return this.reachable;
  };

  // =============================================================== controller
  var turnRate = 0.04, turnSign = 1;
  var ctl = { pi: 0 };
  var guide = null, hasPads = false, endPos = null, padList = [];

  function wrap(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }

  // Target point: lookahead along the guide path, shifted sideways by `off` units.
  function target(px, pz, off, look) {
    var path = guide;
    if (!path || path.length < 2) return endPos ? [endPos[0], endPos[2]] : null;
    var i = ctl.pi, best = i, bd = 1e12, lim = Math.min(path.length, i + 40);
    for (var k = Math.max(0, i - 3); k < lim; k++) {
      var d = (path[k][0] - px) * (path[k][0] - px) + (path[k][2] - pz) * (path[k][2] - pz);
      if (d < bd) { bd = d; best = k; }
    }
    ctl.pi = best;
    var acc = 0, j = best;
    while (j < path.length - 1 && acc < look) {
      acc += Math.hypot(path[j + 1][0] - path[j][0], path[j + 1][2] - path[j][2]); j++;
    }
    var t = path[j], pr = path[Math.max(0, j - 1)];
    var tx = t[0], tz = t[2];
    if (j >= path.length - 1 && endPos) { tx = endPos[0]; tz = endPos[2]; }
    if (off) {
      var dx = t[0] - pr[0], dz = t[2] - pr[2], l = Math.hypot(dx, dz) || 1;
      tx += (dz / l) * off; tz += (-dx / l) * off;
    }
    return [tx, tz];
  }
  function heading() { return (window.rotation || 0) - 3.14; }
  function steerMask(tx, tz, px, pz) {
    var err = wrap(Math.atan2(tx - px, tz - pz) - heading());
    var dead = turnRate * 0.55;
    if (err > dead) return turnSign > 0 ? 2 : 1;
    if (err < -dead) return turnSign > 0 ? 1 : 2;
    return 0;
  }
  function onPad(p) {
    for (var i = 0; i < padList.length; i++) {
      var q = padList[i];
      if (Math.abs(q[0] - p.x) < 2.6 && Math.abs(q[2] - p.z) < 2.6 && Math.abs(q[1] - p.y) < 3.5) return true;
    }
    return false;
  }
  // mode: {off, look, steer: 0 policy | 1 left | 2 right, jump}
  function policy(mode) {
    var p = window.player.position;
    var m = 0;
    if (mode && mode.steer) m = mode.steer;
    else {
      var t = target(p.x, p.z, mode ? mode.off : 0, mode && mode.look ? mode.look : 9);
      if (t) m = steerMask(t[0], t[1], p.x, p.z);
    }
    if (hasPads && ((mode && mode.jump) || onPad(p))) m |= 4;
    return m;
  }

  // =============================================================== search
  var POLICY0 = { off: 0, look: 9 };
  function segmentSet() {
    var set = [];
    [0, 2, -2, 4, -4, 6, -6].forEach(function (o) {
      [6, 12, 20, 30, 45].forEach(function (k) { set.push({ k: k, mode: { off: o, look: 9 }, cost: Math.abs(o) * 10 + k }); });
    });
    [1, 2].forEach(function (s) { [3, 6, 10, 16, 25, 40].forEach(function (k) { set.push({ k: k, mode: { steer: s }, cost: 40 + k }); }); });
    if (hasPads) [0, 2, -2].forEach(function (o) { [4, 10, 20].forEach(function (k) { set.push({ k: k, mode: { off: o, look: 9, jump: true }, cost: 20 + k }); }); });
    set.sort(function (a, b) { return a.cost - b.cost; });
    return set;
  }

  async function yieldUI(t0) {
    if (performance.now() - t0.v > 40) { await sleep(0); t0.v = performance.now(); if (cancelled) throw new Error("cancelled"); }
  }

  async function freshStart() {
    window.__iceDodoSimEnd = null;
    window.score = -1;
    if (!I.restartRun()) throw new Error("Can't restart this map from here");
    var t = performance.now();
    while (performance.now() - t < 12000) {
      await sleep(120);
      if (window.score === 0 && window.alive && window.player && window.scene) { await sleep(500); if (window.score === 0) return; }
      if (cancelled) throw new Error("cancelled");
    }
    throw new Error("The map didn't restart in time");
  }

  async function generate() {
    if (plan.state === "running") { cancelled = true; return; }
    var map = I.curMap();
    if (!map) { I.toast("Pathfinder only works on maps opened from the menu"); return; }
    cancelled = false;
    var budgetMs = (I.S.pathTime || 180) * 1000, t0 = performance.now();
    var tUI = { v: performance.now() };
    setStatus("running", "Preparing…", 1);
    var result = null;
    try {
      simOn();
      await freshStart();
      var w = W(), p0 = window.player.position;
      var spawn = [p0.x, p0.y, p0.z];
      var info = scan();
      if (!info.endings.length) throw new Error("No finish found on this map");
      endPos = info.endings[0].pos;
      padList = info.pads.map(function (p) { return p.pos; });
      hasPads = padList.length > 0;

      bodies = bodyList();
      dynMeshes = null;

      // --- measure steering: one frame left, one frame right
      var s0 = snap();
      var rot0 = window.rotation;
      for (var q = 0; q < 12; q++) tick(2);
      var dr = window.rotation - rot0;
      restore(s0);
      turnSign = dr >= 0 ? 1 : -1;      // does the "right" key increase rotation?
      turnRate = Math.max(0.004, Math.abs(dr) / 12);

      // --- probe which meshes move on their own
      setStatus("running", "Scanning the map…", 3);
      var movers = new Set(), base = new Map();
      info.ground.forEach(function (m) { base.set(m, [m.position.x, m.position.y, m.position.z, m.rotation ? m.rotation.y : 0]); });
      var probeSnap = snap();
      for (var f = 0; f < 150; f++) { tickLite(); await yieldUI(tUI); }
      info.ground.forEach(function (m) {
        var b = base.get(m);
        if (Math.abs(m.position.x - b[0]) + Math.abs(m.position.y - b[1]) + Math.abs(m.position.z - b[2]) + Math.abs((m.rotation ? m.rotation.y : 0) - b[3]) > 1e-4) movers.add(m);
      });
      restore(probeSnap);
      var moverNames = new Set(); movers.forEach(function (m) { moverNames.add(m.name); });

      // --- build the ground grid
      var field = new Field(info, spawn);
      info.ground.forEach(function (m) { if (!movers.has(m)) field.addMesh(m); });
      var sampleFrames = 0;
      if (movers.size) {
        setStatus("running", "Sampling " + movers.size + " moving platforms…", 5);
        var sampleN = 24, step = 50;
        for (var sI = 0; sI < sampleN; sI++) {
          movers.forEach(function (m) { field.addMesh(m); });
          for (var ff = 0; ff < step; ff++) { tickLite(); sampleFrames++; await yieldUI(tUI); }
          setStatus("running", "Sampling moving platforms… " + (sI + 1) + "/" + sampleN, 5 + sI / sampleN * 10);
        }
        movers.forEach(function (m) { field.addMesh(m); });
      }
      field.markHazards();
      var ok = field.solve(spawn);
      guide = ok ? field.path : null;
      window.__iceDodoPlanDebug = { ok: ok, goals: field.goals, spawn: spawn, pathLen: field.path && field.path.length, filled: field.layers.filter(Boolean).length, ground: info.ground.length, movers: movers.size, cell: field.cell };
      if (!ok) setStatus("running", "No complete route found on the grid; steering straight at the finish", 16);

      // --- fresh, exact start for the search
      await freshStart();
      bodies = bodyList();
      lean(moverNames);
      dynMeshes = window.scene.meshes.length > 400
        ? window.scene.meshes.filter(function (m) { return moverNames.has(m.name) || m === window.player || (m.legacyPhysicsImpostor && m.legacyPhysicsImpostor.getParam("mass") > 0); })
        : null;
      ctl.pi = 0;

      // --- drive + repair, in passes. Every pass starts from a fresh map and replays the log so far, so a
      // pass that needs no repair is also a verification (the physics isn't bit-exact across restarts).
      var log = [], maxFrames = 36000, deaths = 0, finishFrame = -1, verified = false;
      var segs = segmentSet();
      var frame = 0, passRepairs = 0, pass = 0, maxPasses = 4;
      function statusLine() {
        var span = guide ? Math.max(600, guide.length * (field.cell / Math.max(0.05, window.speed || 0.15)) * 0.9) : 2000;
        var pct = 20 + Math.min(70, (frame / span) * 70);
        setStatus("running", (pass > 1 ? "Pass " + pass + " · " : "") + "frame " + frame + " · repairs " + deaths + " · " + Math.round((performance.now() - t0) / 1000) + "s", pct);
      }
      for (pass = 1; pass <= maxPasses && !verified; pass++) {
        if (pass > 1) {
          setStatus("running", "Verifying the route (pass " + pass + ")…", 90);
          await freshStart();
          bodies = bodyList();
          lean(moverNames);
          dynMeshes = window.scene.meshes.length > 400
            ? window.scene.meshes.filter(function (m) { return moverNames.has(m.name) || m === window.player || (m.legacyPhysicsImpostor && m.legacyPhysicsImpostor.getParam("mass") > 0); })
            : null;
        }
        ctl.pi = 0; frame = 0; passRepairs = 0; finishFrame = -1;
        var snaps = [{ f: 0, s: snap(), pi: 0 }];
        while (frame < maxFrames) {
          if (performance.now() - t0 > budgetMs) throw new Error("Out of time (" + Math.round(budgetMs / 1000) + "s). Raise the time budget in the Pathfinder settings.");
          var pm0 = policy(null);                  // also keeps the path tracker in step while replaying the log
          var m = frame < log.length ? log[frame] : pm0;
          tick(m); if (frame >= log.length) log.push(m); frame++;
          var e = simEnd();
          if (e) {
            if (e.win) { finishFrame = frame; log.length = frame; break; }
            window.__iceDodoSimEnd = null; deaths++; passRepairs++;
            (window.__iceDodoPlanDebug.deaths = window.__iceDodoPlanDebug.deaths || []).push({ pass: pass, frame: frame, msg: e.msg, pos: [window.player.position.x, window.player.position.y, window.player.position.z].map(function (v) { return +v.toFixed(1); }) });
            var fixed = false;
            var backs = [45, 90, 180, 360, 720];
            for (var bI = 0; bI < backs.length && !fixed; bI++) {
              var want = Math.max(0, frame - backs[bI]);
              var sIdx = 0; for (var z = 0; z < snaps.length; z++) if (snaps[z].f <= want) sIdx = z;
              var base0 = snaps[sIdx];
              var horizon = frame + 45;
              var tried = 0, chosen = null;
              for (var c = 0; c < segs.length && !chosen; c++) {
                var res = await evaluate(base0, [segs[c]], horizon, log, tUI, t0, budgetMs);
                tried++;
                // a fix only counts if it also survives when the start is nudged a little (the physics isn't bit-exact)
                if (res.ok) {
                  var rb1 = await evaluate(base0, [segs[c]], horizon, log, tUI, t0, budgetMs, 0.04);
                  var rb2 = rb1.ok ? await evaluate(base0, [segs[c]], horizon, log, tUI, t0, budgetMs, -0.04) : rb1;
                  if (rb1.ok && rb2.ok) chosen = [segs[c]]; else segs[c].best = res.surv;
                } else segs[c].best = res.surv;
                if (tried % 3 === 0) setStatus("running", "Repairing near frame " + frame + " · try " + tried + " (rewind " + backs[bI] + ")", plan.pct);
              }
              if (!chosen && bI >= 1) {
                var firsts = segs.filter(function (sg) { return sg.best != null; }).sort(function (a, b) { return b.best - a.best; }).slice(0, 8);
                for (var a1 = 0; a1 < firsts.length && !chosen; a1++) {
                  for (var c2 = 0; c2 < segs.length && !chosen; c2++) {
                    var r2 = await evaluate(base0, [firsts[a1], segs[c2]], horizon, log, tUI, t0, budgetMs);
                    if (r2.ok && (await evaluate(base0, [firsts[a1], segs[c2]], horizon, log, tUI, t0, budgetMs, 0.04)).ok) chosen = [firsts[a1], segs[c2]];
                  }
                }
              }
              if (chosen) {
                log.length = base0.f; snaps.length = sIdx + 1;
                restore(base0.s); frame = base0.f; ctl.pi = base0.pi;
                for (var cs = 0; cs < chosen.length; cs++) {
                  for (var kk = 0; kk < chosen[cs].k; kk++) {
                    var mk = policy(chosen[cs].mode); tick(mk); log.push(mk); frame++;
                    if (frame % 30 === 0) snaps.push({ f: frame, s: snap(), pi: ctl.pi });
                    if (simEnd()) break;
                  }
                }
                fixed = !simEnd();
                if (!fixed) window.__iceDodoSimEnd = null;
              }
              statusLine();
            }
            if (!fixed) throw new Error("Stuck at frame " + frame + ". The map may need a jump or trick the planner can't find.");
            continue;
          }
          if (frame % 30 === 0) snaps.push({ f: frame, s: snap(), pi: ctl.pi });
          if (frame % 60 === 0) statusLine();
          await yieldUI(tUI);
        }
        if (finishFrame < 0) throw new Error("No finish within " + maxFrames + " frames");
        verified = passRepairs === 0;
      }
      var ch = [], last = -1;
      for (var lf = 0; lf < log.length; lf++) if (log[lf] !== last) { ch.push([lf, log[lf]]); last = log[lf]; }
      result = { ch: ch, len: log.length + 2, verified: verified, frames: finishFrame, repairs: deaths, secs: Math.round((performance.now() - t0) / 1000) };
    } catch (err) {
      var msg = String(err && err.message || err);
      if (msg === "cancelled") { setStatus("idle", "Cancelled", 0); I.toast("Pathfinder cancelled"); }
      else { setStatus("error", msg, 0); I.toast("Pathfinder: " + msg.slice(0, 70)); console.warn("[modmenu] pathfinder:", err); }
    } finally {
      simOff();
      dynMeshes = null;
      I.fs.frozen = false;
      try { await freshStart2(); } catch (e) {}
    }
    if (result) {
      var name = "Pathfinder · " + map.replace(/_/g, " ") + (result.verified ? "" : " (unverified)");
      var saved = I.addMacro({
        id: "p" + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36),
        map: map, name: name, len: result.len, ch: result.ch, t: Date.now()
      });
      if (saved) {
        var msg2 = (result.frames / 60).toFixed(1) + "s route · " + result.repairs + " repairs · " + result.secs + "s" + (result.verified ? " · verified" : " · NOT verified");
        setStatus("done", name + " — " + msg2, 100);
        I.toast("Pathfinder: macro ready (" + (result.frames / 60).toFixed(1) + "s) — press the play key");
      } else setStatus("error", "Macro was too long to store", 0);
    }
  }
  // after planning: put the real game back at a clean start (unfrozen)
  async function freshStart2() {
    window.score = -1; I.fs.frozen = false;
    I.restartRun();
    await sleep(300);
  }

  // Try prefix segments from a snapshot, then the plain policy until `horizon`. ok = reached horizon alive (or won).
  async function evaluate(base0, segs, horizon, log, tUI, t0, budgetMs, pert) {
    restore(base0.s); ctl.pi = base0.pi;
    if (pert) { var pp = window.player, pbd = pp.legacyPhysicsImpostor.physicsBody; pp.position.x += pert; if (pbd) pbd.position.x += pert; }
    var f = base0.f, surv = f;
    function step(mode) {
      var m = policy(mode); tick(m); f++;
      var e = simEnd(); if (e) { window.__iceDodoSimEnd = null; return e.win ? 2 : 1; }
      surv = f; return 0;
    }
    for (var s = 0; s < segs.length; s++) {
      for (var k = 0; k < segs[s].k; k++) { var r = step(segs[s].mode); if (r === 2) return { ok: true, surv: f, depth: s }; if (r === 1) return { ok: false, surv: surv, depth: s }; }
    }
    while (f < horizon) { var r2 = step(null); if (r2 === 2) return { ok: true, surv: f, depth: segs.length }; if (r2 === 1) return { ok: false, surv: surv, depth: segs.length }; if ((f & 15) === 0) await yieldUI(tUI); }
    if (performance.now() - t0 > budgetMs) throw new Error("Out of time");
    return { ok: true, surv: f, depth: segs.length };
  }

  window.__iceDodoPlanStart = generate;
  window.__iceDodoPlanCancel = function () { cancelled = true; };
  window.__iceDodoPlanInternals = { prep: function (lns) { bodies = bodyList(); if (lns) lean(new Set()); }, simOn: simOn, simOff: simOff, snap: function () { return snap(); }, restore: restore, tick: tick, scan: scan, Field: Field, W: W };
})();
