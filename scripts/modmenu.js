/* eslint-disable */
// Ice Dodo - Mod Menu
// Toggle the menu with the INSERT key (or click the small "MOD" tab).
//
// Everything here is client-side only: it wraps the game's own constant
// controller (cc.get) and draws on a transparent overlay canvas. It never
// touches the network.
(function () {
  "use strict";
  if (window.__modMenuLoaded) return;
  window.__modMenuLoaded = true;

  // ---------------------------------------------------------------- settings
  var DEFAULTS = {
    speed: 1,        // multiplier on cc "speed"
    jumpHeight: 1,   // multiplier on cc "jumpHeight"
    jumpSpeed: 1,    // multiplier on cc "jumpSpeed" (jump distance)
    gravity: 1,      // multiplier on gravity.y
    steer: 1,        // multiplier on cc "steer"
    fullbright: false,
    outlines: false,
    outlineRange: 150,
    trajectory: false
  };
  var STORE_KEY = "iceDodoModMenu.v1";
  var S = Object.assign({}, DEFAULTS);
  try {
    var saved = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
    if (saved && typeof saved === "object") {
      Object.keys(DEFAULTS).forEach(function (k) {
        if (typeof saved[k] === typeof DEFAULTS[k]) S[k] = saved[k];
      });
    }
  } catch (e) {}
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) {} }

  // ------------------------------------------- hook the game's constant table
  // The game reads every tunable through cc.get(key, mapValue). Wrapping it
  // means the multipliers also apply to values that map scripts set.
  function installHook() {
    var cc = window.cc;
    if (!cc || cc.__modHooked) return !!(cc && cc.__modHooked);
    var orig = cc.get.bind(cc);
    cc.get = function (key, top) {
      var v = orig(key, top);
      try {
        switch (key) {
          case "speed":      return v * S.speed;
          case "steer":      return v * S.steer;
          case "jumpSpeed":  return v * S.jumpSpeed;
          case "jumpHeight": return v * S.jumpHeight;
          case "gravity":
            if (v && typeof v === "object") {
              if (v.y != null) v.y = v.y * S.gravity;
              if (v._y != null) v._y = v._y * S.gravity;
            }
            return v;
          case "light.intensity":
            return S.fullbright ? Math.max(v, 2.5) : v;
        }
      } catch (e) {}
      return v;
    };
    cc.__modHooked = true;
    return true;
  }

  // Push the current multipliers into the live game globals.
  function applyToGame() {
    try {
      if (!installHook()) return;
      if (window.scene && window.camera && window.light && window.player) window.cc.refresh();
    } catch (e) { console.warn("[modmenu] refresh failed", e); }
  }

  // --------------------------------------------------------------------- UI
  var css = [
    "#imm-root{position:fixed;top:12px;left:12px;z-index:2147483600;font:12px/1.35 system-ui,Segoe UI,Arial,sans-serif;color:#e8eefc;user-select:none}",
    "#imm-tab{position:fixed;top:12px;left:12px;z-index:2147483600;padding:4px 9px;border-radius:6px;background:rgba(15,20,35,.85);color:#7fd4ff;font:700 11px system-ui,Arial,sans-serif;letter-spacing:.08em;cursor:pointer;border:1px solid rgba(127,212,255,.35)}",
    "#imm-panel{width:250px;background:rgba(12,16,30,.92);border:1px solid rgba(127,212,255,.35);border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,.45);overflow:hidden;backdrop-filter:blur(6px)}",
    "#imm-head{display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:linear-gradient(90deg,#1b2b4d,#143a52);cursor:move;font-weight:700;letter-spacing:.06em}",
    "#imm-head small{font-weight:400;opacity:.65;letter-spacing:0}",
    "#imm-close{cursor:pointer;opacity:.8;padding:0 4px;font-size:15px}",
    "#imm-body{padding:8px 10px 10px}",
    "#imm-body h4{margin:10px 0 4px;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#7fd4ff;opacity:.85}",
    "#imm-body h4:first-child{margin-top:2px}",
    ".imm-row{display:flex;align-items:center;justify-content:space-between;margin:5px 0}",
    ".imm-row label{flex:1}",
    ".imm-val{width:44px;text-align:right;color:#9fe3b5;font-variant-numeric:tabular-nums}",
    ".imm-slider{width:100%;margin:0 0 4px;accent-color:#4cc2ff}",
    ".imm-switch{position:relative;width:34px;height:18px;border-radius:9px;background:#39425c;cursor:pointer;transition:background .15s;flex:none}",
    ".imm-switch::after{content:'';position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#fff;transition:left .15s}",
    ".imm-switch.on{background:#2fb26b}",
    ".imm-switch.on::after{left:18px}",
    "#imm-reset{margin-top:10px;width:100%;padding:6px;border:0;border-radius:6px;background:#2a3454;color:#e8eefc;cursor:pointer;font:inherit}",
    "#imm-reset:hover{background:#364170}",
    "#imm-hint{margin-top:6px;text-align:center;opacity:.5;font-size:10px}",
    "#imm-overlay{position:fixed;left:0;top:0;pointer-events:none;z-index:2147483000}"
  ].join("\n");

  var els = {};      // key -> {slider,val} | {sw}
  var panel, tab, root;

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "text") n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { n.appendChild(c); });
    return n;
  }
  function fmt(k, v) {
    return k === "outlineRange" ? String(Math.round(v)) : v.toFixed(2) + "x";
  }
  function slider(key, label, min, max, step) {
    var val = el("span", { class: "imm-val", text: fmt(key, S[key]) });
    var input = el("input", { type: "range", class: "imm-slider", min: min, max: max, step: step });
    input.value = S[key];
    input.addEventListener("input", function () {
      S[key] = parseFloat(input.value);
      val.textContent = fmt(key, S[key]);
      save(); applyToGame();
    });
    // Don't let a focused slider eat the game's arrow-key controls.
    input.addEventListener("change", function () { input.blur(); });
    els[key] = { slider: input, val: val };
    return el("div", null, [el("div", { class: "imm-row" }, [el("label", { text: label }), val]), input]);
  }
  function toggle(key, label, onChange) {
    var sw = el("div", { class: "imm-switch" + (S[key] ? " on" : ""), role: "switch", tabindex: "-1" });
    sw.addEventListener("click", function () {
      S[key] = !S[key];
      sw.classList.toggle("on", S[key]);
      save(); applyToGame();
      if (onChange) onChange();
    });
    els[key] = { sw: sw };
    return el("div", { class: "imm-row" }, [el("label", { text: label }), sw]);
  }

  function buildMenu() {
    var style = el("style", { text: css });
    document.head.appendChild(style);

    tab = el("div", { id: "imm-tab", text: "MOD" });
    tab.addEventListener("click", function () { setOpen(true); });

    var close = el("span", { id: "imm-close", text: "×" });
    close.addEventListener("click", function () { setOpen(false); });
    var head = el("div", { id: "imm-head" }, [
      el("span", { text: "MOD MENU " }, [el("small", { text: " [Insert]" })]),
      close
    ]);

    var reset = el("button", { id: "imm-reset", text: "Reset all" });
    reset.addEventListener("click", function () {
      Object.assign(S, DEFAULTS);
      Object.keys(els).forEach(function (k) {
        var e = els[k];
        if (e.slider) { e.slider.value = S[k]; e.val.textContent = fmt(k, S[k]); }
        if (e.sw) e.sw.classList.toggle("on", !!S[k]);
      });
      save(); applyToGame();
    });

    var body = el("div", { id: "imm-body" }, [
      el("h4", { text: "Movement" }),
      slider("speed", "Speed", 0.25, 4, 0.05),
      slider("steer", "Steering", 0.25, 3, 0.05),
      el("h4", { text: "Jumping" }),
      slider("jumpHeight", "Jump height", 0.25, 5, 0.05),
      slider("jumpSpeed", "Jump distance", 0.25, 5, 0.05),
      slider("gravity", "Gravity", 0.1, 2, 0.05),
      el("h4", { text: "Visuals" }),
      toggle("outlines", "Outlines"),
      slider("outlineRange", "Outline range", 30, 400, 5),
      toggle("trajectory", "Trajectory"),
      toggle("fullbright", "Fullbright"),
      reset,
      el("div", { id: "imm-hint", text: "Client-side only. Drag the header to move." })
    ]);

    panel = el("div", { id: "imm-panel" }, [head, body]);
    root = el("div", { id: "imm-root" }, [panel]);
    root.style.display = "none";

    // drag by header
    var drag = null;
    head.addEventListener("mousedown", function (e) {
      if (e.target === close) return;
      var r = root.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      e.preventDefault();
    });
    window.addEventListener("mousemove", function (e) {
      if (!drag) return;
      root.style.left = Math.max(0, Math.min(window.innerWidth - 60, e.clientX - drag.dx)) + "px";
      root.style.top = Math.max(0, Math.min(window.innerHeight - 30, e.clientY - drag.dy)) + "px";
    });
    window.addEventListener("mouseup", function () { drag = null; });

    document.body.appendChild(tab);
    document.body.appendChild(root);
  }

  var open = false;
  function setOpen(v) {
    open = v;
    root.style.display = open ? "block" : "none";
    tab.style.display = open ? "none" : "block";
    // keep the tab where the panel was
    if (!open) { tab.style.left = root.style.left || "12px"; tab.style.top = root.style.top || "12px"; }
    else { root.style.left = tab.style.left || "12px"; root.style.top = tab.style.top || "12px"; }
  }

  window.addEventListener("keydown", function (e) {
    if (e.key === "Insert" || e.code === "Insert") {
      if (root) setOpen(!open);
      e.preventDefault();
    }
  }, true);

  // ------------------------------------------------------- overlay rendering
  var overlay, ctx;
  function ensureOverlay() {
    if (!overlay) {
      overlay = el("canvas", { id: "imm-overlay" });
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

  // -------------------------------------------------------------- main loop
  var lastT = performance.now();
  function frame(t) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.1, (t - lastT) / 1000); lastT = t;
    try {
      installHook();
      var ready = window.scene && window.camera && window.player;
      if (ready) updateMotion(dt);
      if (!S.outlines && !S.trajectory) {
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
      if (S.trajectory) drawTrajectory(m, rect, dt);
    } catch (e) {
      if (!frame.warned) { frame.warned = true; console.warn("[modmenu]", e); }
    }
  }

  // --------------------------------------------------------------- bootstrap
  function init() {
    buildMenu();
    installHook();
    requestAnimationFrame(frame);
    // The map scripts reset constants when a map loads; re-assert the multipliers shortly after.
    setInterval(function () {
      if (S.speed !== 1 || S.steer !== 1 || S.jumpHeight !== 1 || S.jumpSpeed !== 1 || S.gravity !== 1 || S.fullbright) {
        var expectSpeed = window.cc && window.cc.get ? window.cc.get("speed") : null;
        if (expectSpeed != null && typeof window.speed === "number" && Math.abs(window.speed - expectSpeed) > 1e-9) applyToGame();
      }
    }, 1000);
  }
  if (document.body) init(); else document.addEventListener("DOMContentLoaded", init);
})();
