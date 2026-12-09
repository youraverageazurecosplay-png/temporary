/* eslint-disable */
// Ice Dodo - Mod Menu (game-side engine)
//
// The game page has no UI of its own. The mod menu is a separate extension
// window (mod/menu.html) that writes its settings to chrome.storage.local; this
// script reads them, hooks the game's constant controller (cc.get), draws the
// overlays (outlines, trajectory, trail, tracer, HUD, keystrokes) and runs
// AUTO SAFE MODE. Press TAB (or the extension shortcut) to open the menu.
//
// Auto Safe Mode: while any "unsafe" module (speed, jump, gravity, checkpoint,
// ultrahard unlock - see mod/spec.js) is on, and for the rest of any run that
// used one, every write of progress is blocked:
//   * cloud sync, replay submission (fetch to /api/sync_to_cloud etc.)
//   * saving a new completion locally (so it can't be uploaded later)
// With no hacks on, nothing is touched and the game behaves normally.
// Nothing here makes network requests of its own.
(function () {
  "use strict";
  if (window.__modMenuLoaded) return;
  window.__modMenuLoaded = true;

  var SPEC = window.IceDodoModSpec;
  if (!SPEC) { console.warn("[modmenu] mod/spec.js did not load"); return; }

  function el(tag, attrs) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }

  // ================================================================== config
  var store = (window.chrome && chrome.storage && chrome.storage.local) || null;
  var origSet = store && store.set ? store.set.bind(store) : null;   // unwrapped (see safe mode)
  var origGet = store && store.get ? store.get.bind(store) : null;

  var cfg = {};
  var cfgLoaded = !store;   // with no extension storage there is no menu, so nothing is on

  // Effective values the rest of this file reads, derived from the saved config.
  var S = {
    speed: 1, steer: 1, jumpHeight: 1, jumpSpeed: 1, gravity: 1,
    fov: 1, camRadius: null, camAngle: null, fullbright: false,
    outlines: false, outlineRange: 150, trajectory: false,
    trail: false, trailLength: 240, finishTracer: false,
    infoHud: false, keystrokes: false,
    checkpoint: false, saveKey: "KeyC", loadKey: "KeyV",
    unlock: false
  };

  function mod(id) { return cfg[id] || {}; }
  function isOn(id) { return !!mod(id).on; }
  function num(id, key) {
    var v = mod(id)[key];
    return typeof v === "number" && isFinite(v) ? v : SPEC.defaultOf(id, key);
  }
  function str(id, key) {
    var v = mod(id)[key];
    return typeof v === "string" && v ? v : SPEC.defaultOf(id, key);
  }
  function hacksOn() { return SPEC.unsafeIds.filter(isOn); }

  var unlockApplied = false, unlockTries = 0;

  function applyConfig(c) {
    cfg = c || {};
    cfgLoaded = true;
    S.speed = isOn("speed") ? num("speed", "value") : 1;
    S.steer = isOn("steer") ? num("steer", "value") : 1;
    S.jumpHeight = isOn("jumpBoost") ? num("jumpBoost", "value") : 1;
    S.jumpSpeed = isOn("longJump") ? num("longJump", "value") : 1;
    S.gravity = isOn("lowGravity") ? num("lowGravity", "value") : 1;
    S.fov = isOn("fov") ? num("fov", "value") : 1;
    S.camRadius = isOn("cameraDistance") ? num("cameraDistance", "value") : null;
    S.camAngle = isOn("cameraAngle") ? num("cameraAngle", "value") * Math.PI / 180 : null;
    S.fullbright = isOn("fullbright");
    S.outlines = isOn("outlines");
    S.outlineRange = num("outlines", "range");
    S.trajectory = isOn("trajectory");
    S.trail = isOn("trail");
    S.trailLength = Math.round(num("trail", "length"));
    S.finishTracer = isOn("finishTracer");
    S.infoHud = isOn("infoHud");
    S.keystrokes = isOn("keystrokes");
    S.checkpoint = isOn("checkpoint");
    S.saveKey = str("checkpoint", "saveKey");
    S.loadKey = str("checkpoint", "loadKey");
    if (!S.trail) trail.length = 0;

    if (hacksOn().length) run.tainted = true;   // taint immediately, don't wait for a frame

    S.unlock = isOn("unlockUltrahard");
    window.__iceDodoForceUltrahard = S.unlock;  // read by the patched getGraduationTier
    if (S.unlock !== unlockApplied) { unlockApplied = S.unlock; unlockTries = 0; reloadMainState(); }

    applyToGame();
    beat();
  }

  if (store) {
    origGet(SPEC.configKey, function (r) { applyConfig(r && r[SPEC.configKey]); });
    chrome.storage.onChanged.addListener(function (changes, area) {
      if (area === "local" && changes[SPEC.configKey]) applyConfig(changes[SPEC.configKey].newValue);
    });
  }

  // ====================================================== Ultrahard unlock bridge
  function rootProxy() {
    try {
      var root = document.getElementById("app");
      var inst = root && root._vnode && root._vnode.component;
      return inst && inst.proxy;
    } catch (e) { return null; }
  }
  function reloadMainState() {
    var px = rootProxy();
    if (px && typeof px.reloadMainState === "function") { try { px.reloadMainState(); } catch (e) {} }
  }
  // The game computes its tier once per main-state load; make sure the flag took.
  function ensureUnlock() {
    if (!S.unlock || unlockTries >= 20) return;
    var px = rootProxy();
    if (px && px.mainState && px.mainState.graduationTier !== 2) { unlockTries++; reloadMainState(); }
  }

  // =============================================== hook the game's constant table
  // The game reads every tunable through cc.get(key, mapValue). Wrapping it means
  // the modifiers also apply to values that map scripts set.
  function installHook() {
    var cc = window.cc;
    if (!cc) return false;
    if (cc.__modHooked) return true;
    var orig = cc.get.bind(cc);
    cc.get = function (key, top) {
      var v = orig(key, top);
      try {
        switch (key) {
          case "speed":           return v * S.speed;
          case "steer":           return v * S.steer;
          case "jumpSpeed":       return v * S.jumpSpeed;
          case "jumpHeight":      return v * S.jumpHeight;
          case "gravity":
            if (v && typeof v === "object") {
              if (v.y != null) v.y = v.y * S.gravity;
              if (v._y != null) v._y = v._y * S.gravity;
            }
            return v;
          case "light.intensity": return S.fullbright ? Math.max(v, 2.5) : v;
          case "camera.fov mul2": return v * S.fov;
          // absolute overrides (the game feeds its own result back in for these)
          case "radius":          return S.camRadius != null ? S.camRadius : v;
          case "cameraDownAngle": return S.camAngle != null ? S.camAngle : v;
        }
      } catch (e) {}
      return v;
    };
    cc.__modHooked = true;
    return true;
  }

  // Push the current values into the live game globals.
  function applyToGame() {
    try {
      if (!installHook()) return;
      if (window.scene && window.camera && window.light && window.player) window.cc.refresh();
    } catch (e) { console.warn("[modmenu] refresh failed", e); }
  }

  // ============================================================ AUTO SAFE MODE
  var BLOCKED_API_PATHS = ["/api/sync_to_cloud", "/api/submit_replay", "/api/submit_project_replay"];
  var LOCAL_COMPLETIONS_KEY = "completedMaps";   // FStorageKeyEnum.LocalCompletedMaps

  var safe = { blockedNet: 0, blockedLocal: 0 };
  var run = { tainted: false, lastScore: 0, lastAlive: false, lastMap: "" };

  // Blocking is on while a hack is on, for the rest of a run that used one, and
  // (fail-safe) until the saved config has been read.
  function blocking() { return !cfgLoaded || run.tainted || hacksOn().length > 0; }

  // 1) server writes: the game funnels every request through fetch()
  function isProgressWrite(input) {
    try {
      var url = typeof input === "string" ? input : (input && input.url) || String(input);
      return BLOCKED_API_PATHS.indexOf(new URL(url, location.href).pathname) !== -1;
    } catch (e) { return false; }
  }
  var origFetch = window.fetch;
  if (typeof origFetch === "function") {
    window.fetch = function (input, init) {
      if (isProgressWrite(input) && blocking()) {
        safe.blockedNet++;
        beat();
        // A failed-looking response makes the game take its normal "sync failed" path.
        return Promise.resolve(new Response(JSON.stringify({ error: "Blocked by Mod Menu Auto Safe Mode" }),
          { status: 503, headers: { "Content-Type": "application/json" } }));
      }
      return origFetch.apply(window, arguments);
    };
  }

  // 2) local completions: a completion saved locally is uploaded by the next
  //    sync, so a hacked completion must never be saved in the first place.
  function completionsIncrease(oldArr, newArr) {
    var byMap = {};
    oldArr.forEach(function (e) { byMap[e.mapId] = e; });
    return newArr.some(function (e) {
      var o = byMap[e.mapId];
      return !o || e.count > o.count || e.time < o.time;
    });
  }
  if (store && origSet && origGet) {
    try {
      store.set = function (items, cb) {
        if (items && Object.prototype.hasOwnProperty.call(items, LOCAL_COMPLETIONS_KEY) && blocking()) {
          var next = null;
          try { next = JSON.parse(items[LOCAL_COMPLETIONS_KEY]); } catch (e) {}
          if (Array.isArray(next) && next.length) {
            origGet(LOCAL_COMPLETIONS_KEY, function (r) {
              var prev = [];
              try { prev = JSON.parse(r[LOCAL_COMPLETIONS_KEY] || "[]"); } catch (e) {}
              if (completionsIncrease(prev, next)) {
                safe.blockedLocal++;
                beat();
                if (typeof cb === "function") cb();      // pretend it saved so the UI flow continues
              } else {
                origSet(items, cb);
              }
            });
            return;
          }
        }
        return origSet(items, cb);
      };
    } catch (e) { console.warn("[modmenu] could not guard local saves", e); }
  }

  // 3) run tracking: a run is "tainted" if a hack was on at any point during it.
  //    window.score counts frames and is reset to 0 on every (re)start.
  function trackRun() {
    var sc = window.score, alive = window.alive, map = window.currentMapId || "";
    if (map !== run.lastMap) cp = null;           // checkpoints belong to one map
    var restarted = (typeof sc === "number" && sc < run.lastScore) ||
                    (alive === true && run.lastAlive === false) ||
                    map !== run.lastMap;
    if (restarted) { run.tainted = false; trail.length = 0; }
    if (hacksOn().length) run.tainted = true;
    run.lastScore = typeof sc === "number" ? sc : 0;
    run.lastAlive = alive === true;
    run.lastMap = map;
  }

  // Tell the menu window what's going on (game running? safe mode state?).
  var lastBeatAt = 0;
  function beat() {
    if (!origSet) return;
    var now = Date.now();
    if (now - lastBeatAt < 250) return;
    lastBeatAt = now;
    var o = {};
    o[SPEC.beatKey] = {
      t: now,
      map: window.currentMapId || "",
      ready: !!(window.scene && window.player),
      safe: { blocking: blocking(), hacks: hacksOn(), tainted: run.tainted,
              blockedNet: safe.blockedNet, blockedLocal: safe.blockedLocal }
    };
    try { origSet(o); } catch (e) {}
  }
  if (store) setInterval(beat, 2000);

  window.__modmenu = { S: S, safe: safe, run: run, blocking: blocking, config: function () { return cfg; } };

  // ========================================================== practice: checkpoint
  var cp = null, toasts = [];
  function toast(msg) {
    toasts.push({ msg: msg, until: performance.now() + 1700 });
    if (toasts.length > 3) toasts.shift();
  }
  function typing(e) {
    var t = e.target, tag = t && t.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || (t && t.isContentEditable);
  }
  function saveCheckpoint() {
    var p = window.player;
    if (!p) return;
    cp = { pos: [p.position.x, p.position.y, p.position.z], rot: window.rotation || 0 };
    toast("Checkpoint saved");
  }
  function loadCheckpoint() {
    var p = window.player, imp = p && p.legacyPhysicsImpostor;
    if (!cp) { toast("No checkpoint saved on this map"); return; }
    if (!p || !imp) return;
    try {
      var V3 = BABYLON.Vector3, Q = BABYLON.Quaternion;
      window.rotation = cp.rot;
      p.rotationQuaternion = null;
      p.cannonQuaternion = Q.Identity();
      p.position = new V3(cp.pos[0], cp.pos[1], cp.pos[2]);
      p.rotation = new V3(0, 0, 0);
      imp.resetCompletely(cp.pos);
      imp.setLinearVelocity(new V3(0, 0, 0));
      imp.setAngularVelocity(new V3(0, 0, 0));
      imp.setDeltaPosition(new V3(0, 0, 0));
      imp.setDeltaRotation(Q.Identity());
      try { imp._physicsEngine.getPhysicsPlugin().setTransformationFromPhysicsBody(imp); } catch (e) {}
      tr.prev = null; tr.hv[0] = tr.hv[1] = tr.vyEst = 0;
      run.tainted = true;
      toast("Checkpoint loaded");
    } catch (e) { console.warn("[modmenu] checkpoint load failed", e); }
  }

  // ============================================================== hotkeys
  function openMenu() {
    try { chrome.runtime.sendMessage({ type: "iceDodoMod.openMenu" }); } catch (e) {}
  }
  window.addEventListener("keydown", function (e) {
    if (typing(e)) return;
    if (e.code === "Tab" && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) {
      e.preventDefault();               // don't move browser focus
      if (!e.repeat) openMenu();
      return;
    }
    if (S.checkpoint && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey) {
      if (e.code === S.saveKey) { e.preventDefault(); saveCheckpoint(); }
      else if (e.code === S.loadKey) { e.preventDefault(); loadCheckpoint(); }
    }
  }, true);

  // ---------------------------------------------------------- trail (state)
  var trail = [];
  function recordTrail() {
    if (!S.trail) return;
    var p = window.player.position, n = trail.length;
    if (n) {
      var l = trail[n - 1], dx = p.x - l[0], dy = p.y - l[1], dz = p.z - l[2], d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < 0.0025) return;
      if (d2 > 900) trail.length = 0;          // teleport / respawn: start a new trail
    }
    trail.push([p.x, p.y, p.z]);
    while (trail.length > S.trailLength) trail.shift();
  }

  // ------------------------------------------------------- overlay rendering
  var overlay, ctx;
  function ensureOverlay() {
    if (!overlay) {
      overlay = el("canvas", { id: "imm-overlay" });
      overlay.style.cssText = "position:fixed;left:0;top:0;pointer-events:none;z-index:2147483000";
      document.body.appendChild(overlay);
      ctx = overlay.getContext("2d");
    }
    var dpr = window.devicePixelRatio || 1;
    var w = window.innerWidth, h = window.innerHeight;
    if (overlay.width !== Math.round(w * dpr) || overlay.height !== Math.round(h * dpr)) {
      overlay.width = Math.round(w * dpr);
      overlay.height = Math.round(h * dpr);
      overlay.style.width = w + "px";
      overlay.style.height = h + "px";
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
  }

  var NEAR = 0.05;
  // world -> clip space using the scene's view*projection matrix
  function clip(m, x, y, z) {
    return [
      x * m[0] + y * m[4] + z * m[8] + m[12],
      x * m[1] + y * m[5] + z * m[9] + m[13],
      x * m[3] + y * m[7] + z * m[11] + m[15]
    ];
  }
  function toScreen(c, rect) {
    return [rect.left + (c[0] / c[2] * 0.5 + 0.5) * rect.width,
            rect.top + (-c[1] / c[2] * 0.5 + 0.5) * rect.height];
  }
  // clip a segment against the near plane, return [sx1,sy1,sx2,sy2] or null
  function seg(a, b, rect) {
    if (a[2] < NEAR && b[2] < NEAR) return null;
    if (a[2] < NEAR) { a = lerpToNear(a, b); }
    else if (b[2] < NEAR) { b = lerpToNear(b, a); }
    var p = toScreen(a, rect), q = toScreen(b, rect);
    return [p[0], p[1], q[0], q[1]];
  }
  function lerpToNear(behind, front) {
    var t = (NEAR - behind[2]) / (front[2] - behind[2]);
    return [behind[0] + (front[0] - behind[0]) * t,
            behind[1] + (front[1] - behind[1]) * t, NEAR];
  }

  var BOX_EDGES = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];

  function meshSet(arr) {
    var s = new Set();
    try { (arr || []).forEach(function (m) { if (m) s.add(m); }); } catch (e) {}
    return s;
  }

  function drawOutlines(m, rect) {
    var sc = window.scene, cam = window.camera, player = window.player;
    if (!sc || !cam) return;
    var cp = cam.position, range2 = S.outlineRange * S.outlineRange;
    var endings = meshSet(window.endings), cones = meshSet(window.cones),
        pads = meshSet(window.jumppads), drift = meshSet(window.driftPads);
    var meshes = sc.meshes, drawn = 0;
    ctx.lineWidth = 1.5;
    for (var i = 0; i < meshes.length && drawn < 700; i++) {
      var mesh = meshes[i];
      if (!mesh || mesh === player || !mesh.isEnabled() || !mesh.isVisible) continue;
      if (mesh.infiniteDistance || mesh.parent === cam) continue;
      if (!mesh.getTotalVertices || mesh.getTotalVertices() === 0) continue;
      var bi = mesh.getBoundingInfo && mesh.getBoundingInfo();
      if (!bi) continue;
      var c = bi.boundingSphere.centerWorld;
      var dx = c.x - cp.x, dy = c.y - cp.y, dz = c.z - cp.z;
      if (dx * dx + dy * dy + dz * dz > range2) continue;

      var mn = bi.boundingBox.minimum, mx = bi.boundingBox.maximum;
      var w = mesh.getWorldMatrix().m;
      var pts = new Array(8), any = false;
      for (var k = 0; k < 8; k++) {
        var x = (k & 1) ? mx.x : mn.x, y = (k & 2) ? mx.y : mn.y, z = (k & 4) ? mx.z : mn.z;
        var wx = x * w[0] + y * w[4] + z * w[8] + w[12];
        var wy = x * w[1] + y * w[5] + z * w[9] + w[13];
        var wz = x * w[2] + y * w[6] + z * w[10] + w[14];
        pts[k] = clip(m, wx, wy, wz);
        if (pts[k][2] > NEAR) any = true;
      }
      if (!any) continue;

      var color = "rgba(90,210,255,0.85)";                          // platforms / scenery
      if (endings.has(mesh)) color = "rgba(255,215,64,0.95)";       // finish
      else if (cones.has(mesh)) color = "rgba(255,110,64,0.95)";    // cones / hazards
      else if (pads.has(mesh)) color = "rgba(80,255,140,0.95)";     // jump pads
      else if (drift.has(mesh)) color = "rgba(200,130,255,0.95)";   // drift pads
      ctx.strokeStyle = color;
      ctx.beginPath();
      for (var e = 0; e < 12; e++) {
        var s = seg(pts[BOX_EDGES[e][0]], pts[BOX_EDGES[e][1]], rect);
        if (s) { ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); }
      }
      ctx.stroke();
      drawn++;
    }
  }

  // ------------------------------------------------------------- trajectory
  var tr = { prev: null, hv: [0, 0], vyEst: 0, still: 0, cand: [], candAt: 0, frame: 0 };

  function gravY() {
    var g = window.gravity;
    if (!g) return -9;
    return (g.y != null ? g.y : g._y) || -9;
  }

  function updateMotion(dt) {
    var p = window.player;
    if (!p) return false;
    var pos = p.position;
    if (tr.prev && dt > 0) {
      var vx = (pos.x - tr.prev[0]) / dt, vy = (pos.y - tr.prev[1]) / dt, vz = (pos.z - tr.prev[2]) / dt;
      if (Math.abs(vx) < 400 && Math.abs(vz) < 400 && Math.abs(vy) < 400) { // ignore respawn teleports
        tr.hv[0] += (vx - tr.hv[0]) * 0.35;
        tr.hv[1] += (vz - tr.hv[1]) * 0.35;
        tr.vyEst += (vy - tr.vyEst) * 0.5;
      } else { tr.hv[0] = tr.hv[1] = tr.vyEst = 0; }
      tr.still = Math.abs(pos.y - tr.prev[1]) < 0.002 ? tr.still + 1 : 0;
    }
    tr.prev = [pos.x, pos.y, pos.z];
    return true;
  }

  function nearCollidables() {
    var now = performance.now();
    if (now - tr.candAt < 250) return tr.cand;
    tr.candAt = now;
    var out = [], p = window.player, sc = window.scene;
    if (!sc || !p) return out;
    var pp = p.position;
    var ms = sc.meshes;
    for (var i = 0; i < ms.length; i++) {
      var mesh = ms[i];
      if (mesh === p || !mesh.legacyPhysicsImpostor || !mesh.isEnabled()) continue;
      var bb = mesh.getBoundingInfo().boundingBox;
      var mn = bb.minimumWorld, mx = bb.maximumWorld;
      if (mx.x < pp.x - 90 || mn.x > pp.x + 90 || mx.z < pp.z - 90 || mn.z > pp.z + 90) continue;
      out.push(mesh);
    }
    tr.cand = out;
    return out;
  }

  function drawTrajectory(m, rect, dt) {
    var p = window.player;
    if (!p) return;
    var g = gravY();
    var grounded = tr.still >= 3;
    var vx = tr.hv[0], vz = tr.hv[1], vy;

    if (grounded) {
      // "If you jump now" preview, using the game's jump impulse formula.
      var rot = window.rotation || 0;
      vy = -1.4 * 0.9 * (window.jumpHeight || 1) * g;
      vx += 9 * (window.jumpSpeed || 1) * Math.sin(rot - Math.PI) * 0.24;
      vz += 9 * (window.jumpSpeed || 1) * Math.cos(rot - Math.PI) * 0.24;
    } else {
      vy = tr.vyEst;
      try {
        var lv = p.legacyPhysicsImpostor && p.legacyPhysicsImpostor.getLinearVelocity();
        if (lv && isFinite(lv.y)) vy = lv.y;
      } catch (e) {}
    }

    var step = 1 / 60;
    var x = p.position.x, y = p.position.y, z = p.position.z;
    var cands = nearCollidables();
    if (grounded) {
      var best = null;
      for (var q = 0; q < cands.length; q++) {
        var qb = cands[q].getBoundingInfo().boundingBox, qn = qb.minimumWorld, qx = qb.maximumWorld;
        if (x >= qn.x && x <= qx.x && z >= qn.z && z <= qx.z && qx.y <= y + 0.05 && (best === null || qx.y > best)) best = qx.y;
      }
      if (best !== null && y - best > 0.05 && y - best < 2) tr.rest = y - best;
    }
    var rest = tr.rest || 0.3;
    var pts = [[x, y, z]], landing = null;
    for (var i = 0; i < 240; i++) {
      var nx = x + vx * step, ny = y + vy * step, nz = z + vz * step;
      vy += g * step;
      // coarse landing test against collidable bounding boxes (only when falling)
      if (vy < 0 && i > 2) {
        for (var j = 0; j < cands.length; j++) {
          var bb = cands[j].getBoundingInfo().boundingBox, mn = bb.minimumWorld, mx = bb.maximumWorld;
          var surf = mx.y + rest;   // player's centre rests `rest` above a platform top
          if (nx >= mn.x && nx <= mx.x && nz >= mn.z && nz <= mx.z && y >= surf - 0.4 && ny <= surf) {
            landing = [nx, mx.y, nz]; break;
          }
        }
        if (landing) { pts.push(landing); break; }
      }
      x = nx; y = ny; z = nz;
      pts.push([x, y, z]);
      if (y < p.position.y - 120) break;
    }

    window.__modmenuLast = { grounded: grounded, landing: landing, end: pts[pts.length - 1] };
    // polyline
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    var prev = null;
    for (var k = 0; k < pts.length; k++) {
      var c = clip(m, pts[k][0], pts[k][1], pts[k][2]);
      if (prev) {
        var s = seg(prev, c, rect);
        if (s) {
          var a = 1 - k / pts.length * 0.7;
          ctx.strokeStyle = grounded ? "rgba(255,230,90," + a.toFixed(2) + ")" : "rgba(255,120,200," + a.toFixed(2) + ")";
          ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); ctx.stroke();
        }
      }
      prev = c;
    }
    if (landing) {
      var lc = clip(m, landing[0], landing[1], landing[2]);
      if (lc[2] > NEAR) {
        var sp = toScreen(lc, rect);
        ctx.strokeStyle = "rgba(120,255,160,0.95)"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(sp[0], sp[1], 9, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(sp[0], sp[1], 2.5, 0, Math.PI * 2); ctx.fillStyle = "rgba(120,255,160,0.95)"; ctx.fill();
      }
    }
  }

  // ======================================================= more overlay drawing
  function rrect(x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  }
  function glass(x, y, w, h, r, lit) {
    rrect(x, y, w, h, r);
    ctx.fillStyle = lit ? "rgba(100,210,255,0.6)" : "rgba(14,20,38,0.55)";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = lit ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.25)";
    ctx.stroke();
  }

  // fading breadcrumb trail
  function drawTrail(m, rect) {
    var n = trail.length;
    if (n < 2) return;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    var prev = clip(m, trail[0][0], trail[0][1], trail[0][2]);
    for (var i = 1; i < n; i++) {
      var c = clip(m, trail[i][0], trail[i][1], trail[i][2]);
      var s = seg(prev, c, rect);
      if (s) {
        var a = i / n;
        ctx.strokeStyle = "hsla(" + Math.round(190 + a * 150) + ",95%,65%," + (0.1 + 0.75 * a).toFixed(2) + ")";
        ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); ctx.stroke();
      }
      prev = c;
    }
  }

  // line + distance to the nearest finish
  function endingPos(mesh) {
    if (!mesh) return null;
    if (typeof mesh.getAbsolutePosition === "function") return mesh.getAbsolutePosition();
    return mesh.position || null;
  }
  function drawFinishTracer(m, rect) {
    var list = window.endings, p = window.player.position;
    if (!list || !list.length) return;
    var best = null, bd = Infinity;
    for (var i = 0; i < list.length; i++) {
      var q = endingPos(list[i]);
      if (!q) continue;
      var dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, d = dx * dx + dy * dy + dz * dz;
      if (d < bd) { bd = d; best = q; }
    }
    if (!best) return;
    var dist = Math.sqrt(bd);
    var from = clip(m, p.x, p.y, p.z), to = clip(m, best.x, best.y, best.z);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(255,215,64,0.9)";
    ctx.fillStyle = "rgba(255,215,64,0.95)";
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.textBaseline = "middle";
    if (to[2] > NEAR && from[2] > NEAR) {
      var a = toScreen(from, rect), b = toScreen(to, rect);
      ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(b[0], b[1], 6, 0, Math.PI * 2); ctx.fill();
      ctx.textAlign = "left";
      ctx.fillText("Finish " + Math.round(dist) + "m", b[0] + 11, b[1]);
    } else {
      // behind the camera: edge arrow on the side you should turn towards
      var right = to[0] >= 0;
      ctx.textAlign = right ? "right" : "left";
      ctx.fillText(right ? "Finish " + Math.round(dist) + "m  ▶" : "◀  Finish " + Math.round(dist) + "m",
                   right ? rect.left + rect.width - 16 : rect.left + 16, rect.top + rect.height - 90);
    }
  }

  function drawInfoHud(rect) {
    var p = window.player.position;
    var hs = Math.sqrt(tr.hv[0] * tr.hv[0] + tr.hv[1] * tr.hv[1]);
    var f = typeof window.score === "number" ? window.score : 0;
    var blk = blocking();
    var lines = [
      ["SPEED", hs.toFixed(1) + " u/s"],
      ["POS", p.x.toFixed(1) + ", " + p.y.toFixed(1) + ", " + p.z.toFixed(1)],
      ["TIME", (f / 60).toFixed(2) + "s  " + f + "f"],
      ["STATE", tr.still >= 3 ? "grounded" : "airborne"],
      ["SAVING", blk ? "blocked" : "normal"]
    ];
    var x = rect.left + 14, y = rect.top + rect.height * 0.27, w = 196, lh = 17, h = lines.length * lh + 14;
    glass(x, y, w, h, 12, false);
    ctx.font = "11px ui-monospace, Menlo, Consolas, monospace";
    ctx.textBaseline = "middle";
    for (var i = 0; i < lines.length; i++) {
      var ty = y + 7 + lh * i + lh / 2;
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.fillText(lines[i][0], x + 10, ty);
      ctx.textAlign = "right";
      ctx.fillStyle = lines[i][0] === "SAVING" && blk ? "#ffb340" : "#ffffff";
      ctx.fillText(lines[i][1], x + w - 10, ty);
    }
  }

  function drawKeystrokes(rect) {
    var c = window.controls || {};
    var k = 36, g = 6, x0 = rect.left + 22, y0 = rect.top + rect.height - 170;
    function key(x, y, label, down) {
      glass(x, y, k, k, 9, !!down);
      ctx.font = "600 16px system-ui, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = down ? "#06121f" : "rgba(255,255,255,0.85)";
      ctx.fillText(label, x + k / 2, y + k / 2 + 1);
    }
    key(x0 + k + g, y0, "↑", c.isUpPressed);
    key(x0, y0 + k + g, "←", c.isLeftPressed);
    key(x0 + k + g, y0 + k + g, "↓", c.isDownPressed);
    key(x0 + 2 * (k + g), y0 + k + g, "→", c.isRightPressed);
  }

  function drawToasts(rect) {
    var now = performance.now();
    toasts = toasts.filter(function (t) { return t.until > now; });
    ctx.font = "600 13px system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (var i = 0; i < toasts.length; i++) {
      var w = ctx.measureText(toasts[i].msg).width + 30, h = 30;
      var x = rect.left + rect.width / 2 - w / 2, y = rect.top + 70 + i * 36;
      glass(x, y, w, h, 15, false);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(toasts[i].msg, x + w / 2, y + h / 2 + 1);
    }
  }

  // -------------------------------------------------------------- main loop
  var lastT = performance.now();
  function frame(t) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.1, (t - lastT) / 1000); lastT = t;
    try {
      installHook();
      var ready = window.scene && window.camera && window.player;
      if (ready) { updateMotion(dt); trackRun(); recordTrail(); }
      var any = S.outlines || S.trajectory || S.trail || S.finishTracer || S.infoHud || S.keystrokes || toasts.length;
      if (!any) {
        if (overlay) ctx.clearRect(0, 0, overlay.width, overlay.height);
        return;
      }
      ensureOverlay();
      if (!ready) return;
      var canvas = document.getElementById("babylonCanvas");
      if (!canvas) return;
      var rect = canvas.getBoundingClientRect();
      var m = window.scene.getTransformMatrix().m;
      if (S.outlines) drawOutlines(m, rect);
      if (S.trail) drawTrail(m, rect);
      if (S.trajectory) drawTrajectory(m, rect, dt);
      if (S.finishTracer) drawFinishTracer(m, rect);
      if (S.infoHud) drawInfoHud(rect);
      if (S.keystrokes) drawKeystrokes(rect);
      drawToasts(rect);
    } catch (e) {
      if (!frame.warned) { frame.warned = true; console.warn("[modmenu]", e); }
    }
  }

  // --------------------------------------------------------------- bootstrap
  function init() {
    installHook();
    requestAnimationFrame(frame);
    setInterval(function () {
      try {
        // Map scripts reset constants when a map loads; re-assert if we're modifying movement.
        if (S.speed !== 1 || S.steer !== 1 || S.jumpHeight !== 1 || S.jumpSpeed !== 1 || S.gravity !== 1 ||
            S.fullbright || S.fov !== 1 || S.camRadius != null || S.camAngle != null) {
          var want = window.cc && window.cc.get ? window.cc.get("speed") : null;
          if (want != null && typeof window.speed === "number" && Math.abs(window.speed - want) > 1e-9) applyToGame();
        }
        ensureUnlock();
      } catch (e) {}
    }, 1000);
  }
  if (document.body) init(); else document.addEventListener("DOMContentLoaded", init);
})();
