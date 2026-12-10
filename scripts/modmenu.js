/* eslint-disable */
// Ice Dodo - Mod Menu (game-side engine)
//
// The game page has no UI of its own. The mod menu is a separate extension
// window (mod/menu.html) that writes its settings to chrome.storage.local; this
// script reads them, hooks the game's constant controller (cc.get), draws the
// overlays (outlines, trajectory, trail, tracer, HUD, keystrokes) and runs
// AUTO SAFE MODE. Press TAB (or the extension shortcut) to open the menu.
//
// Auto Safe Mode: while any "unsafe" module (speed, speedhack, jump, gravity,
// noclip, godmode, checkpoint - see mod/spec.js) is on, while a macro is playing
// back, and for the rest of any run that used one, every write of progress is
// blocked. The menu has a toggle to turn Auto Safe Mode off (at your own risk):
//   * cloud sync, replay submission (fetch to /api/sync_to_cloud etc.)
//   * saving a new completion locally (so it can't be uploaded later)
// With no hacks on (or Auto Safe Mode turned off), nothing is touched and the game
// behaves normally.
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
    unlock: false,
    gameSpeed: 1, noclip: false, noclipSpeed: 1, godmode: false,
    macro: false, recKey: "KeyJ", playKey: "KeyK",
    quickRestart: false, restartKey: "KeyT", autoRestart: false,
    frameStep: false, freezeKey: "KeyG", stepKey: "KeyH",
    fovBase: 1, zoom: false, zoomKey: "KeyZ", zoomMul: 3, autoJump: false, noFog: false, noParticles: false,
    pathfinder: false, pathKey: "KeyN", pathTime: 240,
    screenshot: false, shotKey: "F2", tpFinish: false, tpKey: "KeyB", wireframe: false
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

  var zoomHeld = false;
  var unlockApplied = false, unlockTries = 0, iconsApplied = false;

  function applyConfig(c) {
    cfg = c || {};
    cfgLoaded = true;
    S.speed = isOn("speed") ? num("speed", "value") : 1;
    S.steer = isOn("steer") ? num("steer", "value") : 1;
    S.jumpHeight = isOn("jumpBoost") ? num("jumpBoost", "value") : 1;
    S.jumpSpeed = isOn("longJump") ? num("longJump", "value") : 1;
    S.gravity = isOn("lowGravity") ? num("lowGravity", "value") : 1;
    S.fovBase = isOn("fov") ? num("fov", "value") : 1;
    S.zoom = isOn("zoom"); S.zoomKey = str("zoom", "key"); S.zoomMul = num("zoom", "value");
    if (!S.zoom) zoomHeld = false;
    S.fov = S.fovBase / (S.zoom && zoomHeld ? S.zoomMul : 1);
    S.autoJump = isOn("autoJump"); S.noFog = isOn("noFog"); S.noParticles = isOn("noParticles");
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

    S.gameSpeed = isOn("gameSpeed") ? num("gameSpeed", "value") : 1;
    S.noclip = isOn("noclip");
    S.noclipSpeed = num("noclip", "value");
    S.godmode = isOn("godmode");
    S.macro = isOn("macro");
    S.recKey = str("macro", "recKey");
    S.playKey = str("macro", "playKey");
    if (!S.macro) { rec.on = rec.armed = false; pb.on = pb.armed = false; }

    S.quickRestart = isOn("quickRestart"); S.restartKey = str("quickRestart", "key");
    S.autoRestart = isOn("autoRestart");
    S.frameStep = isOn("frameStep"); S.freezeKey = str("frameStep", "freezeKey"); S.stepKey = str("frameStep", "stepKey");
    if (!S.frameStep) { fs.frozen = false; fs.steps = 0; }
    S.pathfinder = isOn("pathfinder"); S.pathKey = str("pathfinder", "genKey"); S.pathTime = num("pathfinder", "time");
    S.screenshot = isOn("screenshot"); S.shotKey = str("screenshot", "key");
    S.tpFinish = isOn("tpFinish"); S.tpKey = str("tpFinish", "key");
    S.wireframe = isOn("wireframe");
    if (!S.wireframe && window.scene && window.scene.forceWireframe) window.scene.forceWireframe = false;

    S.unlock = isOn("unlockUltrahard");
    window.__iceDodoForceUltrahard = S.unlock;  // read by the patched getGraduationTier
    if (S.unlock !== unlockApplied) { unlockApplied = S.unlock; unlockTries = 0; reloadMainState(); }

    S.unlockIcons = isOn("unlockIcons");
    window.__iceDodoUnlockIcons = S.unlockIcons;  // read by the patched SkinUtils.getSkinState
    if (S.unlockIcons !== iconsApplied) { iconsApplied = S.unlockIcons; reloadMainState(); }

    applyLive(false);
    beat(true);
  }

  // Auto Safe Mode switch. Default ON; only an explicit, menu-confirmed OFF disables it.
  var safeOff = false, safeLoaded = !store;
  function applySafe(v) { safeOff = !!(v && v.off === true); safeLoaded = true; beat(true); }

  if (store) {
    origGet([SPEC.configKey, SPEC.safeKey, SPEC.macrosKey], function (r) {
      applySafe(r && r[SPEC.safeKey]);
      loadMacros(r && r[SPEC.macrosKey]);
      applyConfig(r && r[SPEC.configKey]);
    });
    chrome.storage.onChanged.addListener(function (changes, area) {
      if (area !== "local") return;
      if (changes[SPEC.safeKey]) applySafe(changes[SPEC.safeKey].newValue);
      if (changes[SPEC.macrosKey]) loadMacros(changes[SPEC.macrosKey].newValue);
      if (changes[SPEC.configKey]) applyConfig(changes[SPEC.configKey].newValue);
      if (changes[SPEC.cmdKey]) onCommand(changes[SPEC.cmdKey].newValue);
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

  // Push changed values into the live game. This deliberately does NOT call cc.refresh():
  // that also re-applies the player's scaling and the physics impostor, which shoves the
  // player around. Only the groups whose values actually changed are touched, and only
  // the globals those values feed.
  var applied = {};
  function sig(group) {
    switch (group) {
      case "move": return [S.speed, S.steer, S.jumpSpeed, S.jumpHeight].join();
      case "grav": return String(S.gravity);
      case "cam":  return [S.fov, S.camRadius, S.camAngle].join();
      case "light": return String(S.fullbright);
    }
  }
  function applyLive(force) {
    try {
      if (!installHook()) return;
      var cc = window.cc;
      if (!(window.scene && window.camera && window.light && window.player)) { applied = {}; return; }
      var a = window.a;
      ["move", "grav", "cam", "light"].forEach(function (g) {
        var sg = sig(g);
        if (!force && applied[g] === sg) return;
        var first = applied[g] === undefined;
        applied[g] = sg;
        if (first && sg === sig0[g]) return;      // nothing modified, nothing to undo
        switch (g) {
          case "move":
            window.speed = cc.get("speed"); window.steer = cc.get("steer");
            window.jumpSpeed = cc.get("jumpSpeed"); window.jumpHeight = cc.get("jumpHeight");
            break;
          case "grav": if (a && a.g) a.g(null, null, null); break;
          case "cam":
            window.plane_cam_d = null; window.plane_cam_cd = null;
            window.radius = cc.get("radius"); window.cameraDownAngle = cc.get("cameraDownAngle");
            if (a) { a.fov_mul2 && a.fov_mul2(null); a.cam_d && a.cam_d(null); a.cur_d && a.cur_d(null); a.cur_cd && a.cur_cd(null); }
            break;
          case "light": window.light.intensity = cc.get("light.intensity"); break;
        }
      });
    } catch (e) { console.warn("[modmenu] live update failed", e); }
  }
  var sig0 = { move: "1,1,1,1", grav: "1", cam: "1,null,null", light: "false" };

  // ============================================================ AUTO SAFE MODE
  var BLOCKED_API_PATHS = ["/api/sync_to_cloud", "/api/submit_replay", "/api/submit_project_replay"];
  var LOCAL_COMPLETIONS_KEY = "completedMaps";   // FStorageKeyEnum.LocalCompletedMaps

  var safe = { blockedNet: 0, blockedLocal: 0 };
  var run = { tainted: false, lastScore: 0, lastAlive: false, lastMap: "" };
  // macro playback is a hack too, but only while it's actually driving the game
  function hackNames() { return hacksOn().concat(pb.on ? ["macro"] : []); }

  // Blocking is on while a hack is on, for the rest of a run that used one, and
  // (fail-safe) until the saved config has been read.
  function blocking() {
    if (!safeLoaded || !cfgLoaded) return true;   // fail safe until the settings are read
    if (safeOff) return false;                    // the user turned Auto Safe Mode off (at their own risk)
    return run.tainted || hacksOn().length > 0;
  }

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
    if (hackNames().length) run.tainted = true;
    run.lastScore = typeof sc === "number" ? sc : 0;
    run.lastAlive = alive === true;
    run.lastMap = map;
  }

  // Tell the menu window what's going on (game running? safe mode state?).
  var lastBeatAt = 0;
  function beat(force) {
    if (!origSet) return;
    var now = Date.now();
    if (!force && now - lastBeatAt < 250) return;
    lastBeatAt = now;
    var o = {};
    o[SPEC.beatKey] = {
      t: now,
      map: window.currentMapId || "",
      ready: !!(window.scene && window.player),
      safe: { blocking: blocking(), off: safeOff, hacks: hackNames(), tainted: run.tainted,
              blockedNet: safe.blockedNet, blockedLocal: safe.blockedLocal },
      macro: { state: rec.on ? "rec" : rec.armed ? "rec-armed" : pb.on ? "play" : pb.armed ? "play-armed" : "idle",
               frame: typeof window.score === "number" ? window.score : 0 },
      plan: window.__iceDodoPlan ? { state: window.__iceDodoPlan.state, msg: window.__iceDodoPlan.msg, pct: window.__iceDodoPlan.pct } : null
    };
    try { origSet(o); } catch (e) {}
  }
  if (store) setInterval(beat, 2000);


  // ========================================================== helpers: world access
  var toasts = [];
  function toast(msg) {
    toasts.push({ msg: msg, until: performance.now() + 1700 });
    if (toasts.length > 3) toasts.shift();
  }
  function typing(e) {
    var t = e.target, tag = t && t.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || (t && t.isContentEditable);
  }
  function gameWorld() { var px = rootProxy(); return (px && px.world) || null; }

  // Move the player somewhere instantly with no leftover velocity.
  function teleport(pos, rot) {
    var p = window.player, imp = p && p.legacyPhysicsImpostor;
    if (!p || !imp) return false;
    var V3 = BABYLON.Vector3, Q = BABYLON.Quaternion;
    if (rot != null) window.rotation = rot;
    p.rotationQuaternion = null;
    p.cannonQuaternion = Q.Identity();
    p.position = new V3(pos[0], pos[1], pos[2]);
    p.rotation = new V3(0, 0, 0);
    imp.resetCompletely(pos);
    imp.setLinearVelocity(new V3(0, 0, 0));
    imp.setAngularVelocity(new V3(0, 0, 0));
    imp.setDeltaPosition(new V3(0, 0, 0));
    imp.setDeltaRotation(Q.Identity());
    try { imp._physicsEngine.getPhysicsPlugin().setTransformationFromPhysicsBody(imp); } catch (e) {}
    tr.prev = null; tr.hv[0] = tr.hv[1] = tr.vyEst = 0;
    return true;
  }

  // ========================================================== practice: checkpoint
  // A checkpoint snapshots the whole game state, not just the player: the frame
  // counter (timer), player pose + velocity, camera, the movement/jump/drift managers,
  // the map script's own fields, and every object that moved (platforms, movers).
  var cp = null;
  var WIN_KEYS = ["rotation", "score", "speed", "steer", "jumpHeight", "jumpSpeed", "isTouchingDriftPad",
                  "isSpinLocked", "cam_horizontal", "cam_vertical", "cam_depression", "cameraRightAngle", "radius", "cameraDownAngle"];

  function isVec(v) { return v && typeof v === "object" && typeof v.x === "number" && typeof v.y === "number" && typeof v.z === "number" && !v.getClassName; }
  // copy an object's plain fields: numbers, strings, booleans, vectors, short number arrays
  function snapFields(o) {
    var out = {};
    if (!o || typeof o !== "object") return out;
    Object.keys(o).forEach(function (k) {
      var v;
      try { v = o[k]; } catch (e) { return; }
      var t = typeof v;
      if (t === "number" || t === "boolean" || t === "string" || v === null) out[k] = { v: v };
      else if (isVec(v) || (v && typeof v.clone === "function" && /Vector|Quaternion|Color/.test(v.getClassName ? v.getClassName() : ""))) out[k] = { c: v.clone() };
      else if (Array.isArray(v) && v.length <= 64 && v.every(function (n) { return typeof n === "number"; })) out[k] = { a: v.slice() };
    });
    return out;
  }
  function restoreFields(o, snap) {
    if (!o || !snap) return;
    Object.keys(snap).forEach(function (k) {
      var e = snap[k];
      try {
        if ("v" in e) { if (o[k] !== e.v) o[k] = e.v; }
        else if ("c" in e) { var cur = o[k]; if (cur && typeof cur.copyFrom === "function") cur.copyFrom(e.c); else o[k] = e.c.clone(); }
        else if ("a" in e) { var arr = o[k]; if (Array.isArray(arr)) { arr.length = 0; Array.prototype.push.apply(arr, e.a); } else o[k] = e.a.slice(); }
      } catch (err) {}
    });
  }
  function stateObjects() {
    var w = gameWorld(), list = [];
    list.push(["map", window.map]);
    if (w && w.playerManager) {
      var pm = w.playerManager;
      list.push(["jump", pm.jumpManager]);
      list.push(["wings", pm.jumpManager && pm.jumpManager.wingManager]);
      list.push(["drift", pm.driftManager]);
      try { list.push(["driftH", pm.driftManager && pm.driftManager.getDriftHandler()]); } catch (e) {}
      list.push(["camMgr", pm.cameraManager]);
      list.push(["move", pm.moveManager]);
      list.push(["collide", pm.collisionManager]);
    }
    return list;
  }
  function snapMeshes() {
    var out = [], ms = window.scene ? window.scene.meshes : [], p = window.player;
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      if (!m || m === p) continue;
      out.push({
        m: m, pos: m.position.clone(), rot: m.rotation ? m.rotation.clone() : null,
        q: m.rotationQuaternion ? m.rotationQuaternion.clone() : null,
        sc: m.scaling.clone(), vis: m.isVisible, en: m.isEnabled(false)
      });
    }
    return out;
  }
  function moved(a, b) { return Math.abs(a.x - b.x) > 1e-6 || Math.abs(a.y - b.y) > 1e-6 || Math.abs(a.z - b.z) > 1e-6; }

  function saveCheckpoint() {
    var p = window.player, imp = p && p.legacyPhysicsImpostor;
    if (!p || !imp) return;
    var lv = null, av = null;
    try { lv = imp.getLinearVelocity(); lv = lv && lv.clone(); av = imp.getAngularVelocity(); av = av && av.clone(); } catch (e) {}
    cp = {
      pos: [p.position.x, p.position.y, p.position.z], rot: window.rotation || 0,
      lv: lv, av: av,
      cq: p.cannonQuaternion ? p.cannonQuaternion.clone() : null,
      pr: p.rotation ? p.rotation.clone() : null,
      win: {}, objs: stateObjects().map(function (e) { return [e[0], e[1], snapFields(e[1])]; }),
      meshes: snapMeshes(),
      cam: window.camera ? { pos: window.camera.position.clone(), rot: window.camera.rotation.clone(), fov: window.camera.fov } : null,
      gravity: window.gravity && typeof window.gravity.clone === "function" ? window.gravity.clone() : null
    };
    WIN_KEYS.forEach(function (k) { if (typeof window[k] === "number" || typeof window[k] === "boolean") cp.win[k] = window[k]; });
    cp.frame = typeof window.score === "number" ? window.score : 0;
    cp.rch = rec.on ? rec.ch.filter(function (e) { return e[0] < cp.frame; }).map(function (e) { return [e[0], e[1]]; }) : null;   // the inputs that led here
    cp.rmap = curMap();
    toast("Checkpoint saved");
  }
  function loadCheckpoint() {
    var p = window.player, imp = p && p.legacyPhysicsImpostor;
    if (!cp) { toast("No checkpoint saved on this map"); return; }
    if (!p || !imp) return;
    try {
      var V3 = BABYLON.Vector3;
      // 1) world objects first, so the player lands in the world as it was
      cp.meshes.forEach(function (s) {
        var m = s.m;
        if (!m || (m.isDisposed && m.isDisposed())) return;
        var changed = moved(m.position, s.pos);
        m.position.copyFrom(s.pos);
        if (s.rot && m.rotation) m.rotation.copyFrom(s.rot);
        if (s.q) { if (m.rotationQuaternion) m.rotationQuaternion.copyFrom(s.q); else m.rotationQuaternion = s.q.clone(); }
        m.scaling.copyFrom(s.sc);
        if (m.isVisible !== s.vis) m.isVisible = s.vis;
        if (m.isEnabled(false) !== s.en) m.setEnabled(s.en);
        var mi = m.legacyPhysicsImpostor;
        if (mi && changed && mi.physicsBody && mi.physicsBody.position) {   // a mover: re-sync its body
          m.computeWorldMatrix(true);
          var ap = m.getAbsolutePosition();
          mi.physicsBody.position.set(ap.x, ap.y, ap.z);
          if (mi.physicsBody.velocity) mi.physicsBody.velocity.set(0, 0, 0);
        }
      });
      // 2) game + map state
      cp.objs.forEach(function (e) { restoreFields(e[1], e[2]); });
      Object.keys(cp.win).forEach(function (k) { try { window[k] = cp.win[k]; } catch (e) {} });
      if (cp.gravity && window.gravity && typeof window.gravity.copyFrom === "function") window.gravity.copyFrom(cp.gravity);
      // 3) player
      teleport(cp.pos, cp.rot);
      if (cp.cq) p.cannonQuaternion = cp.cq.clone();
      if (cp.pr) p.rotation = cp.pr.clone();
      if (cp.lv) imp.setLinearVelocity(cp.lv.clone());
      if (cp.av) imp.setAngularVelocity(cp.av.clone());
      window.score = cp.win.score != null ? cp.win.score : window.score;
      // 4) camera
      if (cp.cam && window.camera) {
        window.camera.position.copyFrom(cp.cam.pos);
        window.camera.rotation.copyFrom(cp.cam.rot);
        window.camera.fov = cp.cam.fov;
        if (window.light) window.light.position = window.camera.position;
      }
      if ((rec.on || rec.armed) && cp.rch && cp.rmap === curMap()) {   // rewind the recording to this checkpoint (works across deaths/restarts)
        rec.ch = cp.rch.map(function (e) { return [e[0], e[1]]; });
        rec.last = rec.ch.length ? rec.ch[rec.ch.length - 1][1] : -1;
        rec.len = cp.frame; rec.map = cp.rmap; rec.armed = false; rec.on = true;
      } else if (rec.on || rec.armed) toast("This checkpoint was saved while not recording, so the macro may not replay exactly");
      applied = {};            // our modifiers may have been overwritten by restored globals
      applyLive(true);
      run.tainted = true;
      toast("Checkpoint loaded");
    } catch (e) { console.warn("[modmenu] checkpoint load failed", e); }
  }

  // =========================================================== godmode + noclip
  var god = { safe: null };
  // Called by the patched gotoEnding for every death. Return true to cancel it.
  window.__iceDodoGod = function (message, E) {
    try {
      if (!S.godmode && !S.noclip) return false;
      if (E && (message === E.SelfDestructed || message === E.EndOfReplay)) return false;   // your own R key still works
      run.tainted = true;
      if (E && (message === E.FellToDeath || message === E.LeftTheOrbit)) {
        if (god.safe && teleport(god.safe, null)) { toast("Godmode: back on solid ground"); return true; }
        return !!S.noclip;   // no safe spot yet: godmode lets you die, noclip never dies
      }
      return true;
    } catch (e) { return false; }
  };
  function godTrack() {
    var p = window.player, imp = p && p.legacyPhysicsImpostor;
    if (!S.godmode || !imp || p.position.y < -5 || p.position.y > 60) return;
    try {
      var lv = imp.getLinearVelocity();
      if (lv && Math.abs(lv.y) < 0.03) god.safe = [p.position.x, p.position.y + 0.05, p.position.z];
    } catch (e) {}
  }

  var keys = {};
  window.addEventListener("keydown", function (e) { keys[e.code] = true; }, true);
  window.addEventListener("keyup", function (e) { keys[e.code] = false; }, true);
  window.addEventListener("blur", function () { keys = {}; });

  var nc = { on: false };
  // Called at the start of every player frame (patched into FPlayerManager.onFrame).
  // Returning true skips the game's own movement, physics checks and death checks.
  window.__iceDodoNoclip = function () {
    if (!S.noclip) { nc.on = false; return false; }
    var p = window.player, cam = window.camera, imp = p && p.legacyPhysicsImpostor;
    if (!p || !cam || !imp) return false;
    run.tainted = true;
    if (!nc.on) { nc.on = true; toast("Noclip: WASD move · Space up · Shift down · Q/E turn"); }
    var sp = 0.35 * S.noclipSpeed;
    var rot = window.rotation || 0;
    if (keys.KeyQ) rot -= 0.035;
    if (keys.KeyE) rot += 0.035;
    window.rotation = rot;
    var fx = Math.sin(rot - 3.14), fz = Math.cos(rot - 3.14);
    var f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    var r = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    var u = (keys.Space ? 1 : 0) - (keys.ShiftLeft || keys.ShiftRight ? 1 : 0);
    var dx = (fx * f + fz * r) * sp, dz = (fz * f - fx * r) * sp, dy = u * sp;
    var V3 = BABYLON.Vector3, Q = BABYLON.Quaternion;
    p.position.x += dx; p.position.y += dy; p.position.z += dz;
    p.cannonQuaternion = Q.Identity();
    p.cannonQuaternion.multiplyInPlace(Q.RotationYawPitchRoll(rot, 0, 0));
    p.rotation = p.cannonQuaternion.toEulerAngles();
    // keep the physics body glued to the mesh with no velocity
    try {
      var b = imp.physicsBody;
      if (b && b.position) { b.position.set(p.position.x, p.position.y, p.position.z); b.velocity && b.velocity.set(0, 0, 0); b.angularVelocity && b.angularVelocity.set(0, 0, 0); }
      imp.setLinearVelocity(new V3(0, 0, 0));
    } catch (e) {}
    // camera + light follow, like the game's own movement step
    var ro = rot + (window.cameraRightAngle || 0);
    cam.position.x = p.position.x + Math.sin(ro) * window.cam_horizontal;
    cam.position.z = p.position.z + Math.cos(ro) * window.cam_horizontal;
    cam.position.y = p.position.y + window.cam_vertical;
    cam.rotation.y = 3.14 + ro;
    cam.rotation.x = window.cam_depression;
    if (window.light) window.light.position = cam.position;
    try { window.map.render_update(); window.map.section_update(); } catch (e) {}
    return true;
  };

  // ================================================================== speedhack
  var tickAcc = 0;
  var fs = { frozen: false, steps: 0 };   // Frame Step
  // Called once per rendered frame: how many game-logic frames to run.
  window.__iceDodoTicks = function () {
    if (fs.frozen) { if (fs.steps > 0) { fs.steps--; return 1; } return 0; }
    var s = S.gameSpeed;
    if (s === 1) { tickAcc = 0; return 1; }
    tickAcc += s;
    var n = Math.floor(tickAcc);
    tickAcc -= n;
    return Math.min(n, 12);
  };

  // =================================================================== macros
  // The game takes ALL its input from one controls object that it rebuilds every
  // frame and counts frames in window.score, so a macro is just the frame numbers at
  // which the L/R/U/D state changed. Playback overwrites that object each frame.
  var BIT = { isLeftPressed: 1, isRightPressed: 2, isUpPressed: 4, isDownPressed: 8 };
  var macros = [];
  var rec = { on: false, armed: false, ch: [], last: -1, len: 0, map: "", at: 0, sid: 0 };
  var pb = { on: false, armed: false, macro: null, i: 0, cur: 0, at: 0, last: null };

  function cleanMacro(m) {
    if (!m || typeof m !== "object" || typeof m.id !== "string" || typeof m.map !== "string" || !Array.isArray(m.ch)) return null;
    var len = Math.floor(m.len);
    if (!(len > 0) || len > 1e6 || m.ch.length > 2e5) return null;
    var ch = [], lastF = -1;
    for (var i = 0; i < m.ch.length; i++) {
      var e = m.ch[i];
      if (!Array.isArray(e) || e.length !== 2) return null;
      var f = Math.floor(e[0]), k = Math.floor(e[1]);
      if (!(f >= 0) || f < lastF || !(k >= 0 && k <= 15)) return null;
      ch.push([f, k]); lastF = f;
    }
    return { id: m.id.slice(0, 64), map: m.map.slice(0, 128), name: String(m.name || m.map).slice(0, 80), len: len, ch: ch, t: +m.t || 0 };
  }
  function loadMacros(raw) {
    var out = [];
    if (Array.isArray(raw)) raw.forEach(function (m) { var c = cleanMacro(m); if (c) out.push(c); });
    macros = out;
  }
  function saveMacros() {
    if (!origSet) return;
    var o = {}; o[SPEC.macrosKey] = macros;
    try { origSet(o); } catch (e) {}
  }
  function curMap() { return window.currentMapId || ""; }
  function maskOf(c) {
    var k = 0;
    for (var n in BIT) if (c[n]) k |= BIT[n];
    return k;
  }
  function restartRun() {
    var px = rootProxy(), id = curMap();
    if (!id || !px || typeof px.restartMap !== "function") return false;
    try { px.restartMap(id); return true; } catch (e) { return false; }
  }

  function startRecord() {
    if (!S.macro) return;
    if (!curMap()) { toast("Macros only work on maps from the menu"); return; }
    pb.on = pb.armed = false;
    rec.armed = true; rec.on = false; rec.at = performance.now(); rec.map = curMap();
    toast("Recording — restarting the map…");
    if (!restartRun()) { rec.armed = false; toast("Couldn't restart the map"); }
  }
  // A recording is only kept when the run is finished (won); deaths, restarts and leaving the map discard it.
  function stopRecord(won) {
    var wasOn = rec.on;
    rec.on = rec.armed = false;
    if (!wasOn) return;
    if (won !== true) { toast("Recording discarded"); return; }
    if (rec.len < 20) { toast("Macro too short, discarded"); return; }
    var d = new Date(), pad = function (n) { return (n < 10 ? "0" : "") + n; };
    var m = {
      id: "m" + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36),
      map: rec.map, name: rec.map.replace(/_/g, " ") + " · " + pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds()),
      len: rec.len, ch: rec.ch, t: Date.now()
    };
    macros.unshift(m);
    if (macros.length > 40) macros.length = 40;
    saveMacros();
    toast("Macro saved (" + (rec.len / 60).toFixed(1) + "s)");
    beat(true);
  }
  function pickMacro(id) {
    var m = null;
    if (id) macros.forEach(function (x) { if (x.id === id) m = x; });
    if (!m) macros.forEach(function (x) { if (!m && x.map === curMap()) m = x; });
    return m;
  }
  function startPlay(id) {
    if (!S.macro) return;
    var m = pickMacro(id);
    if (!m) { toast("No macro saved for this map"); return; }
    if (m.map !== curMap()) { toast("That macro is for " + m.map.replace(/_/g, " ")); return; }
    rec.on = rec.armed = false;
    pb.macro = m; pb.armed = true; pb.on = false; pb.at = performance.now();
    toast("Playing “" + m.name + "” — restarting…");
    if (!restartRun()) { pb.armed = false; toast("Couldn't restart the map"); }
  }
  function stopPlay() {
    if (pb.on || pb.armed) toast("Playback stopped");
    pb.on = pb.armed = false;
    beat(true);
  }
  function onCommand(c) {
    if (!c || typeof c !== "object" || !(Date.now() - (+c.n || 0) < 10000)) return;   // ignore stale commands
    switch (c.type) {
      case "record": if (rec.on || rec.armed) stopRecord(true); else startRecord(); break;
      case "play": if (pb.on || pb.armed) stopPlay(); else startPlay(c.id); break;
      case "stop": stopRecord(true); stopPlay(); break;
      case "plan": if (S.pathfinder && window.__iceDodoPlanStart) window.__iceDodoPlanStart(); break;
      case "plan-cancel": if (window.__iceDodoPlanCancel) window.__iceDodoPlanCancel(); break;
    }
  }

  // Called by the patched onRenderLoop right after the game rebuilt its controls.
  window.__iceDodoInput = function (c) {
    try {
      var sc = window.score;
      if (typeof sc !== "number" || !c) return;
      if (sc === 0) {                                   // first frame of a (re)started run
        if (!pb.armed) pb.on = false;                   // a manual restart ends playback...
        if (rec.on && !rec.armed) { rec.on = false; rec.armed = true; rec.at = Infinity; toast("New attempt, still recording"); }   // ...restarts the attempt
        if (pb.armed) { pb.armed = false; pb.on = true; pb.i = 0; pb.cur = 0; }
        if (rec.armed) { rec.armed = false; rec.on = true; rec.ch = []; rec.last = -1; rec.len = 0; rec.map = curMap(); rec.sid = (rec.sid || 0) + 1; }
      } else if (pb.armed && performance.now() - pb.at > 6000) pb.armed = false;
      else if (rec.armed && performance.now() - rec.at > 6000) rec.armed = false;   // (re-armed attempts use at = Infinity, so they wait)

      if (pb.on) {
        var m = pb.macro;
        if (sc >= m.len || m.map !== curMap()) { pb.on = false; toast("Playback finished"); beat(true); }
        else {
          while (pb.i < m.ch.length && m.ch[pb.i][0] <= sc) { pb.cur = m.ch[pb.i][1]; pb.i++; }
          c.isLeftPressed = !!(pb.cur & 1); c.isRightPressed = !!(pb.cur & 2);
          c.isUpPressed = !!(pb.cur & 4);   c.isDownPressed = !!(pb.cur & 8);
          run.tainted = true;
        }
      } else if (S.autoJump) { c.isUpPressed = true; run.tainted = true; }
      if (!pb.on && rec.on) {
        var k = maskOf(c);
        if (k !== rec.last) { rec.ch.push([sc, k]); rec.last = k; }
        rec.len = sc + 1;
      }
      godTrack();
    } catch (e) {}
  };
  // a recording ends when the run does (death, finish, leaving the map)
  window.__iceDodoEnded = function (didWin) {
    try { if (rec.on && didWin && window.__iceDodoSim !== true) { rec.len = (typeof window.score === "number" ? window.score : rec.len) + 1; stopRecord(true); } } catch (e) {}
  };
  function macroWatch() {
    // a death or restart only starts a fresh attempt; a different map ends the recording
    if ((rec.on || rec.armed) && rec.map && curMap() && curMap() !== rec.map) {
      if (rec.on) stopRecord(false); else { rec.armed = false; toast("Left the map, recording cancelled"); }
    }
    if (pb.on && !window.alive) pb.on = false;
  }

  // ============================================================ small utilities
  function teleportToFinish() {
    var list = window.endings, m = list && list[0];
    if (!m || !m.getAbsolutePosition) { toast("No finish found on this map"); return; }
    var bi = m.getBoundingInfo && m.getBoundingInfo(), top = bi ? bi.boundingBox.maximumWorld.y : m.getAbsolutePosition().y;
    var c = m.getAbsolutePosition();
    if (teleport([c.x, top + 1.5, c.z], null)) { run.tainted = true; toast("Teleported to the finish"); }
  }
  function takeScreenshot() {
    try {
      var canvas = document.getElementById("babylonCanvas");
      if (!canvas || !window.scene) return;
      window.scene.render();                       // the WebGL buffer is only readable right after a render
      var url = canvas.toDataURL("image/png");
      var a = document.createElement("a");
      a.href = url; a.download = "icedodo-" + new Date().toISOString().replace(/[:.]/g, "-") + ".png";
      document.body.appendChild(a); a.click(); a.remove();
      toast("Screenshot saved");
    } catch (e) { toast("Screenshot failed"); }
  }
  function setZoom(h) {
    if (zoomHeld === h) return;
    zoomHeld = h; S.fov = S.fovBase / (h ? S.zoomMul : 1); applyLive(false);
  }
  window.addEventListener("keydown", function (e) { if (S.zoom && e.code === S.zoomKey && !typing(e)) setZoom(true); }, true);
  window.addEventListener("keyup", function (e) { if (e.code === S.zoomKey) setZoom(false); }, true);
  window.addEventListener("blur", function () { setZoom(false); });
  var fogWas = null, partWas = null;
  var wasAlive = false, deadAt = 0;
  function utilWatch() {
    var sc = window.scene;
    if (sc) {
      if (S.noFog) { if (fogWas === null) fogWas = sc.fogEnabled; sc.fogEnabled = false; }
      else if (fogWas !== null) { sc.fogEnabled = fogWas; fogWas = null; }
      if (S.noParticles) { if (partWas === null) partWas = sc.particlesEnabled; sc.particlesEnabled = false; }
      else if (partWas !== null) { sc.particlesEnabled = partWas; partWas = null; }
    }
    if (S.wireframe && window.scene && !window.scene.forceWireframe) window.scene.forceWireframe = true;
    var alive = !!window.alive;
    if (wasAlive && !alive) deadAt = performance.now();
    wasAlive = alive;
    if (S.autoRestart && !alive && deadAt && performance.now() - deadAt > 700) { deadAt = 0; restartRun(); }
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
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (S.frameStep && e.code === S.stepKey) {
      e.preventDefault();
      if (!fs.frozen) { fs.frozen = true; toast("Frame Step: frozen"); }
      fs.steps = Math.min(fs.steps + 1, 4);
      return;
    }
    if (e.repeat) return;
    if (S.frameStep && e.code === S.freezeKey) {
      e.preventDefault(); fs.frozen = !fs.frozen; fs.steps = 0;
      toast(fs.frozen ? "Frame Step: frozen" : "Frame Step: running");
      return;
    }
    if (S.pathfinder && e.code === S.pathKey && window.__iceDodoPlanStart) { e.preventDefault(); window.__iceDodoPlanStart(); return; }
    if (S.quickRestart && e.code === S.restartKey) { e.preventDefault(); if (!restartRun()) toast("Can't restart here"); return; }
    if (S.screenshot && e.code === S.shotKey) { e.preventDefault(); takeScreenshot(); return; }
    if (S.tpFinish && e.code === S.tpKey) { e.preventDefault(); teleportToFinish(); return; }
    if (S.checkpoint) {
      if (e.code === S.saveKey) { e.preventDefault(); saveCheckpoint(); return; }
      if (e.code === S.loadKey) { e.preventDefault(); loadCheckpoint(); return; }
    }
    if (S.macro) {
      if (e.code === S.recKey) { e.preventDefault(); if (rec.on || rec.armed) stopRecord(true); else startRecord(); }
      else if (e.code === S.playKey) { e.preventDefault(); if (pb.on || pb.armed) stopPlay(); else startPlay(); }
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

  function meshSet(arr) {
    var s = new Set();
    try { (arr || []).forEach(function (m) { if (m) s.add(m); }); } catch (e) {}
    return s;
  }

  // Outlines use Babylon's own edge renderer: it draws the real sharp edges of each mesh
  // in the 3D scene (hidden behind things in front of them). It only changes how a mesh
  // is drawn, never its position, size or physics. Meshes are switched on/off by range.
  var outlined = new Set();
  var outlineAt = 0;
  var COLORS = {
    base:   [0.35, 0.82, 1.0, 1],     // platforms / scenery
    finish: [1.0, 0.85, 0.25, 1],
    cone:   [1.0, 0.43, 0.25, 1],
    pad:    [0.31, 1.0, 0.55, 1],
    drift:  [0.78, 0.51, 1.0, 1]
  };
  function edgeColor(mesh, sets) {
    var c = COLORS.base;
    if (sets.endings.has(mesh)) c = COLORS.finish;
    else if (sets.cones.has(mesh)) c = COLORS.cone;
    else if (sets.pads.has(mesh)) c = COLORS.pad;
    else if (sets.drift.has(mesh)) c = COLORS.drift;
    return new BABYLON.Color4(c[0], c[1], c[2], c[3]);
  }
  function outlineEligible(mesh, player, cam) {
    if (!mesh || mesh === player || mesh.isDisposed()) return false;
    if (!mesh.isEnabled() || !mesh.isVisible || mesh.infiniteDistance) return false;
    if (mesh.parent === cam || mesh.parent === player) return false;
    if (!mesh.getTotalVertices || mesh.getTotalVertices() === 0 || mesh.getTotalVertices() > 20000) return false;
    if (mesh.edgesRenderer && !outlined.has(mesh)) return false;       // the game already outlines this one
    return true;
  }
  function clearOutlines() {
    outlined.forEach(function (m) { try { m.disableEdgesRendering(); } catch (e) {} });
    outlined.clear();
  }
  function updateOutlines() {
    var sc = window.scene, cam = window.camera, player = window.player;
    if (!sc || !cam || !window.BABYLON) return;
    var now = performance.now();
    if (now - outlineAt < 300) return;
    outlineAt = now;
    var cp0 = cam.position, range2 = S.outlineRange * S.outlineRange;
    var sets = { endings: meshSet(window.endings), cones: meshSet(window.cones), pads: meshSet(window.jumppads), drift: meshSet(window.driftPads) };
    var meshes = sc.meshes, active = 0, keep = new Set();
    for (var i = 0; i < meshes.length && active < 500; i++) {
      var mesh = meshes[i];
      if (!outlineEligible(mesh, player, cam)) continue;
      var bi = mesh.getBoundingInfo && mesh.getBoundingInfo();
      if (!bi || bi.boundingSphere.radiusWorld > 1500) continue;      // skyboxes and the like
      var c = bi.boundingSphere.centerWorld;
      var dx = c.x - cp0.x, dy = c.y - cp0.y, dz = c.z - cp0.z;
      if (dx * dx + dy * dy + dz * dz > range2) continue;
      keep.add(mesh); active++;
      try {
        if (!outlined.has(mesh)) { mesh.enableEdgesRendering(0.95); outlined.add(mesh); }
        mesh.edgesWidth = 6;
        mesh.edgesColor = edgeColor(mesh, sets);
      } catch (e) { outlined.delete(mesh); }
    }
    outlined.forEach(function (m) {
      if (!keep.has(m)) { try { m.disableEdgesRendering(); } catch (e) {} outlined.delete(m); }
    });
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
      if (ready) {
        updateMotion(dt); trackRun(); recordTrail(); macroWatch(); utilWatch();
        if (S.outlines) updateOutlines(); else if (outlined.size) clearOutlines();
      } else if (outlined.size) outlined.clear();
      var any = S.trajectory || S.trail || S.finishTracer || S.infoHud || S.keystrokes || toasts.length;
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

  window.__modmenu = { S: S, safe: safe, run: run, blocking: blocking, config: function () { return cfg; },
    macros: function () { return macros; }, rec: rec, pb: pb, god: god, outlined: outlined, cmd: onCommand };

  function addMacro(m) {
    var c = cleanMacro(m);
    if (!c) return null;
    macros.unshift(c);
    if (macros.length > 40) macros.length = 40;
    saveMacros(); beat(true);
    return c;
  }
  // internals shared with scripts/pathfinder.js
  window.__modmenuInternals = {
    S: S, run: run, fs: fs, rec: rec, pb: pb, snapFields: snapFields, restoreFields: restoreFields, stateObjects: stateObjects,
    snapMeshes: snapMeshes, teleport: teleport, gameWorld: gameWorld, rootProxy: rootProxy, curMap: curMap,
    restartRun: restartRun, toast: toast, addMacro: addMacro, applyLive: applyLive, WIN_KEYS: WIN_KEYS,
    startPlay: startPlay, beat: beat, hackFlag: function () { run.tainted = true; }
  };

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
          if (want != null && typeof window.speed === "number" && Math.abs(window.speed - want) > 1e-9) applyLive(true);
        }
        ensureUnlock();
      } catch (e) {}
    }, 1000);
  }
  if (document.body) init(); else document.addEventListener("DOMContentLoaded", init);
})();
