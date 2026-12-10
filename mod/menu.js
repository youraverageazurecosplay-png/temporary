/* Ice Dodo mod menu window: Meteor-style category columns with module toggles. */
(function () {
  "use strict";

  var SPEC = window.IceDodoModSpec;
  var CONFIG_KEY = SPEC.configKey;
  var BEAT_KEY = SPEC.beatKey;
  var CATEGORIES = SPEC.categories;
  var MACROS_KEY = SPEC.macrosKey, CMD_KEY = SPEC.cmdKey, SAFE_KEY = SPEC.safeKey;

  var ICONS = {
    movement: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    jumping: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    render: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    practice: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
    player: '<circle cx="12" cy="7" r="3.2"/><path d="M5.5 20c.6-4 3.2-6 6.5-6s5.9 2 6.5 6"/>',
    macros: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/>',
    progress: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>'
  };
  var GEAR = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>';

  var hasStore = !!(window.chrome && chrome.storage && chrome.storage.local);
  var cfg = {};
  var refs = {};   // module id -> { root, inputs: {key: {...}}, def }
  var panels = [];
  var lastBeat = null;
  var macros = [];
  var safeOff = false;

  function $(id) { return document.getElementById(id); }
  function h(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function fmtVal(s, v) {
    switch (s.fmt) {
      case "int": return String(Math.round(v));
      case "deg": return Math.round(v) + "°";
      case "num": return Number(v).toFixed(2);
      default: return Number(v).toFixed(2) + "×";
    }
  }
  function keyLabel(code) {
    if (!code) return "None";
    var map = { Space: "Space", ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓",
                Backquote: "`", Minus: "-", Equal: "=", BracketLeft: "[", BracketRight: "]", Semicolon: ";",
                Quote: "'", Comma: ",", Period: ".", Slash: "/", Backslash: "\\" };
    if (map[code]) return map[code];
    return code.replace(/^Key/, "").replace(/^Digit/, "").replace(/^Numpad/, "Num ");
  }

  // ---------------------------------------------------------------- config
  function normalize(raw) {
    var out = {};
    CATEGORIES.forEach(function (c) { c.modules.forEach(function (m) {
      var r = (raw && raw[m.id]) || {};
      var o = { on: !!r.on };
      m.settings.forEach(function (s) {
        var v = r[s.key];
        if (s.type === "key") o[s.key] = typeof v === "string" && v ? v : s.def;
        else o[s.key] = typeof v === "number" && isFinite(v) ? Math.min(s.max, Math.max(s.min, v)) : s.def;
      });
      out[m.id] = o;
    }); });
    return out;
  }
  var saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var o = {}; o[CONFIG_KEY] = cfg;
      if (hasStore) chrome.storage.local.set(o);
    }, 25);
  }

  // ------------------------------------------------------------------ build
  function build() {
    var cols = $("columns");
    CATEGORIES.forEach(function (cat) {
      var panel = h("section", "panel");
      var head = h("div", "panel-head",
        '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[cat.id] || "") + "</svg>" +
        "<span>" + esc(cat.name) + '</span><span class="badge">0</span>');
      head.title = "Click to collapse";
      head.addEventListener("click", function () { panel.classList.toggle("collapsed"); });
      var list = h("div", "mods");

      cat.modules.forEach(function (m) {
        var root = h("div", "module");
        var row = h("div", "row");
        var tag = m.unsafe ? '<i class="tag" title="Counts as a hack: Auto Safe Mode blocks progress saving while this is on"></i>' : "";
        row.appendChild(h("div", "text", '<div class="name">' + esc(m.name) + tag + '</div><div class="desc">' + esc(m.desc) + "</div>"));
        var ref = { root: root, inputs: {}, cat: cat, def: m };

        if (m.settings.length) {
          var gear = h("button", "gear", GEAR);
          gear.title = "Settings";
          gear.addEventListener("click", function (e) { e.stopPropagation(); root.classList.toggle("open"); });
          row.appendChild(gear);
        }
        row.appendChild(h("div", "switch"));
        row.addEventListener("click", function () { toggle(m.id); });
        row.addEventListener("contextmenu", function (e) {
          e.preventDefault();
          if (m.settings.length) root.classList.toggle("open");
        });
        root.appendChild(row);

        if (m.settings.length) {
          var box = h("div", "settings");
          m.settings.forEach(function (s) {
            if (s.type === "key") box.appendChild(buildKeySetting(m, s, ref));
            else box.appendChild(buildSlider(m, s, ref));
          });
          if (m.custom === "macros") box.appendChild(buildMacros());
          if (m.custom === "pathfinder") box.appendChild(buildPathfinder());
          root.appendChild(box);
        }
        list.appendChild(root);
        refs[m.id] = ref;
      });

      panel.appendChild(head);
      panel.appendChild(list);
      cols.appendChild(panel);
      panels.push({ el: panel, cat: cat, badge: head.querySelector(".badge") });
    });
    cols.appendChild(h("div", "empty", "No modules match your search."));
  }

  function buildSlider(m, s, ref) {
    var wrap = h("div", "setting");
    var val = h("span", "val");
    wrap.appendChild(h("div", "top", "<span>" + esc(s.label) + "</span>")).appendChild(val);
    var input = h("input");
    input.type = "range"; input.min = s.min; input.max = s.max; input.step = s.step;
    input.addEventListener("input", function () {
      cfg[m.id][s.key] = parseFloat(input.value);
      paintInput(s, input, val);
      save();
    });
    wrap.appendChild(input);
    ref.inputs[s.key] = { type: "slider", input: input, val: val, def: s };
    return wrap;
  }

  var listening = null;
  function stopListening() {
    if (!listening) return;
    listening.btn.classList.remove("listening");
    listening.btn.textContent = keyLabel(cfg[listening.id][listening.key]);
    listening = null;
  }
  function buildKeySetting(m, s, ref) {
    var wrap = h("div", "setting keyrow");
    wrap.appendChild(h("span", null, esc(s.label)));
    var btn = h("button", "keybtn");
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (listening && listening.btn === btn) { stopListening(); return; }
      stopListening();
      listening = { btn: btn, id: m.id, key: s.key };
      btn.classList.add("listening");
      btn.textContent = "Press a key…";
    });
    wrap.appendChild(btn);
    ref.inputs[s.key] = { type: "key", btn: btn, def: s };
    return wrap;
  }
  document.addEventListener("keydown", function (e) {
    if (!listening) return;
    e.preventDefault(); e.stopPropagation();
    if (e.code === "Escape") { stopListening(); return; }
    if (e.code === "Backspace" || e.code === "Delete") { cfg[listening.id][listening.key] = ""; save(); stopListening(); return; }
    if (e.ctrlKey || e.altKey || e.metaKey || /^(Shift|Control|Alt|Meta)/.test(e.code)) return;
    if (SPEC.reservedKeys.indexOf(e.code) !== -1) {
      var b = listening.btn;
      b.classList.add("bad"); b.textContent = "Used by game";
      setTimeout(function () { b.classList.remove("bad"); if (listening && listening.btn === b) b.textContent = "Press a key…"; }, 900);
      return;
    }
    cfg[listening.id][listening.key] = e.code;
    save(); stopListening();
  }, true);
  document.addEventListener("click", function () { stopListening(); });

  function paintInput(s, input, val) {
    var v = parseFloat(input.value);
    val.textContent = fmtVal(s, v);
    input.style.setProperty("--p", ((v - s.min) / (s.max - s.min) * 100) + "%");
  }

  // refresh the DOM from cfg without rebuilding it (keeps open/collapsed state)
  function render() {
    var total = 0;
    CATEGORIES.forEach(function (cat) { cat.modules.forEach(function (m) {
      var ref = refs[m.id], c = cfg[m.id];
      ref.root.classList.toggle("on", c.on);
      if (c.on) total++;
      Object.keys(ref.inputs).forEach(function (k) {
        var i = ref.inputs[k];
        if (i.type === "key") { if (!(listening && listening.btn === i.btn)) i.btn.textContent = keyLabel(c[k]); }
        else { i.input.value = c[k]; paintInput(i.def, i.input, i.val); }
      });
    }); });
    panels.forEach(function (p) {
      var n = p.cat.modules.filter(function (m) { return cfg[m.id].on; }).length;
      p.badge.textContent = n;
      p.badge.classList.toggle("some", n > 0);
    });
    $("count").textContent = total + (total === 1 ? " module on" : " modules on");
    paintSafe();
  }

  function toggle(id) { cfg[id].on = !cfg[id].on; render(); save(); }

  // ----------------------------------------------------------------- search
  function applySearch() {
    var q = $("search").value.trim().toLowerCase(), any = false;
    panels.forEach(function (p) {
      var shown = 0;
      p.cat.modules.forEach(function (m) {
        var hit = !q || (m.name + " " + m.desc + " " + p.cat.name).toLowerCase().indexOf(q) !== -1;
        refs[m.id].root.classList.toggle("hidden", !hit);
        if (hit) shown++;
      });
      p.el.classList.toggle("hidden", shown === 0);
      if (q && shown) p.el.classList.remove("collapsed");
      if (shown) any = true;
    });
    document.querySelector(".empty").classList.toggle("show", !any);
  }

  // ------------------------------------------------- auto safe mode + status
  function isLive() { return !!(lastBeat && Date.now() - lastBeat.t < 5000); }

  function paintSafe() {
    var bar = $("safebar");
    if (!bar) return;
    var hacks = SPEC.unsafeIds.filter(function (id) { return cfg[id] && cfg[id].on; });
    var names = hacks.map(function (id) { return SPEC.find(id).name; });
    var sf = isLive() && lastBeat.safe ? lastBeat.safe : null;
    if (sf && sf.hacks) sf.hacks.forEach(function (id) {
      var m = SPEC.find(id);
      if (m && names.indexOf(m.name) === -1) names.push(m.name + " (playing)");
    });
    var blocked = sf ? (sf.blockedNet || 0) + (sf.blockedLocal || 0) : 0;
    var extra = blocked ? " · " + blocked + (blocked === 1 ? " save" : " saves") + " blocked this session" : "";
    var title, detail, chip, state;
    if (safeOff) {
      state = "danger";
      title = "Auto Safe Mode is OFF — at your own risk";
      detail = names.length
        ? names.join(", ") + " · this run can be saved and uploaded to the public leaderboard"
        : "Hacked runs would be saved and uploaded to the public leaderboard";
      chip = "Unprotected";
    } else if (names.length) {
      state = "warn";
      title = "Hacks on — progress saving is blocked";
      detail = names.join(", ") + " · cloud sync, replays and new completions aren’t saved" + extra;
      chip = "Safe mode active";
    } else if (sf && sf.tainted) {
      state = "warn";
      title = "This run used hacks — still blocked";
      detail = "Restart or leave the map and progress saves normally again" + extra;
      chip = "Run tainted";
    } else {
      state = "ok";
      title = "No hacks on — progress saves normally";
      detail = "Auto Safe Mode blocks saving the moment you use Speed, Speedhack, Jump, Noclip, Godmode, Checkpoint or macro playback" + extra;
      chip = "Armed";
    }
    ["ok", "warn", "danger"].forEach(function (c) { bar.classList.toggle(c, c === state); });
    $("safe-title").textContent = title;
    $("safe-detail").textContent = detail;
    $("safe-chip").textContent = chip;
    $("shield-mark").setAttribute("d", state === "ok" ? "m8.8 12.3 2.3 2.3 4.2-4.6" : "M12 8.5v4.5M12 16.2v.1");
    var sw = $("safe-switch");
    sw.setAttribute("aria-checked", safeOff ? "false" : "true");
    sw.title = safeOff ? "Auto Safe Mode: OFF (click to turn on)" : "Auto Safe Mode: on (click to turn off — at your own risk)";
  }

  function setSafeOff(off) {
    safeOff = off;
    var o = {}; o[SAFE_KEY] = { off: off, at: Date.now() };
    if (hasStore) chrome.storage.local.set(o);
    paintSafe();
  }
  function askSafeOff() {
    var modal = $("modal");
    modal.hidden = false;
    $("m-cancel").focus();
    function close() { modal.hidden = true; $("m-ok").onclick = $("m-cancel").onclick = null; }
    $("m-cancel").onclick = close;
    $("m-ok").onclick = function () { close(); setSafeOff(true); };
  }

  // -------------------------------------------------------------- macros
  function send(type, id) {
    var o = {}; o[CMD_KEY] = { n: Date.now(), type: type, id: id || null, r: Math.random() };
    if (hasStore) chrome.storage.local.set(o);
  }
  function saveMacros() { var o = {}; o[MACROS_KEY] = macros; if (hasStore) chrome.storage.local.set(o); }
  var macroUi = null;
  function fmtLen(f) { return (f / 60).toFixed(1) + "s"; }

  function buildMacros() {
    var box = h("div", "macros");
    var state = h("div", "mstate");
    var btns = h("div", "mbtns");
    var bRec = h("button", "pill rec", "Record"), bPlay = h("button", "pill", "Play last"), bStop = h("button", "pill", "Stop");
    var bImp = h("button", "pill", "Import…");
    var file = h("input"); file.type = "file"; file.accept = ".json,application/json"; file.hidden = true;
    bRec.addEventListener("click", function (e) { e.stopPropagation(); send("record"); });
    bPlay.addEventListener("click", function (e) { e.stopPropagation(); send("play"); });
    bStop.addEventListener("click", function (e) { e.stopPropagation(); send("stop"); });
    bImp.addEventListener("click", function (e) { e.stopPropagation(); file.click(); });
    file.addEventListener("change", function () {
      var f = file.files && file.files[0];
      if (!f || f.size > 8e6) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var j = JSON.parse(rd.result), list = Array.isArray(j) ? j : [j], added = 0;
          list.forEach(function (m) {
            if (!m || typeof m.map !== "string" || !Array.isArray(m.ch) || !(m.len > 0)) return;
            m.id = "i" + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36) + added;
            macros.unshift(m); added++;
          });
          if (added) { saveMacros(); renderMacros(); }
        } catch (e) {}
        file.value = "";
      };
      rd.readAsText(f);
    });
    btns.appendChild(bRec); btns.appendChild(bPlay); btns.appendChild(bStop); btns.appendChild(bImp); btns.appendChild(file);
    var ul = h("ul");
    box.appendChild(state); box.appendChild(btns); box.appendChild(ul);
    box.addEventListener("click", function (e) { e.stopPropagation(); });
    macroUi = { state: state, ul: ul };
    return box;
  }
  var pathUi = null;
  function buildPathfinder() {
    var box = h("div", "macros");
    var state = h("div", "mstate");
    var btns = h("div", "mbtns");
    var bGo = h("button", "pill rec", "Generate path"), bStop = h("button", "pill", "Cancel");
    bGo.addEventListener("click", function (e) { e.stopPropagation(); send("plan"); });
    bStop.addEventListener("click", function (e) { e.stopPropagation(); send("plan-cancel"); });
    btns.appendChild(bGo); btns.appendChild(bStop);
    var bar = h("div"); bar.style.cssText = "height:5px;border-radius:3px;background:rgba(255,255,255,.18);overflow:hidden;margin-bottom:6px";
    var fill = h("div"); fill.style.cssText = "height:100%;width:0;background:#30d158;transition:width .3s"; bar.appendChild(fill);
    box.appendChild(btns); box.appendChild(bar); box.appendChild(state);
    box.addEventListener("click", function (e) { e.stopPropagation(); });
    pathUi = { state: state, fill: fill };
    return box;
  }
  function renderPath() {
    if (!pathUi) return;
    var p = lastBeat && isLive() ? lastBeat.plan : null;
    if (!p || p.state === "idle" && !p.msg) { pathUi.state.textContent = "Open a map, then Generate. The result appears under Macro Recorder; play it with the play key."; pathUi.fill.style.width = "0"; return; }
    pathUi.state.innerHTML = (p.state === "running" ? "<b>Planning…</b> " : p.state === "done" ? "<b>Done.</b> " : p.state === "error" ? "<b>Failed:</b> " : "") + esc(p.msg || "");
    pathUi.fill.style.width = (p.state === "done" ? 100 : p.pct || 0) + "%";
    pathUi.fill.style.background = p.state === "error" ? "#ff453a" : "#30d158";
  }
  function renderMacros() {
    renderPath();
    if (!macroUi) return;
    var cur = isLive() ? String(lastBeat.map || "") : "";
    var ms = lastBeat && isLive() && lastBeat.macro ? lastBeat.macro.state : "idle";
    var txt = { idle: "Idle", rec: "<b>Recording…</b> finish or press the record key to stop",
                "rec-armed": "<b>Restarting</b> to record from frame 0", play: "<b>Playing</b> macro",
                "play-armed": "<b>Restarting</b> to play from frame 0" }[ms] || "Idle";
    macroUi.state.innerHTML = txt + (cur ? " · map: " + esc(cur.replace(/_/g, " ")) : " · open a map to use macros");
    macroUi.ul.innerHTML = "";
    if (!macros.length) { macroUi.ul.appendChild(h("li", "none", "No macros yet. Turn the module on, then press the record key in a map.")); return; }
    macros.slice().sort(function (a, b) { return (b.map === cur) - (a.map === cur) || (b.t || 0) - (a.t || 0); }).forEach(function (m) {
      var li = h("li");
      li.appendChild(h("span", "mn", esc(m.name) + "<small>" + esc(m.map.replace(/_/g, " ")) + " · " + fmtLen(m.len) + "</small>"));
      var play = h("button", null, "Play"); play.disabled = m.map !== cur; if (play.disabled) play.style.opacity = ".4";
      play.addEventListener("click", function () { send("play", m.id); });
      var exp = h("button", null, "Export");
      exp.addEventListener("click", function () {
        var blob = new Blob([JSON.stringify({ id: m.id, map: m.map, name: m.name, len: m.len, ch: m.ch, t: m.t })], { type: "application/json" });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = "macro-" + m.map.replace(/[^\w-]+/g, "_") + ".json";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      });
      var del = h("button", null, "Delete");
      del.addEventListener("click", function () { macros = macros.filter(function (x) { return x.id !== m.id; }); saveMacros(); renderMacros(); });
      li.appendChild(play); li.appendChild(exp); li.appendChild(del);
      macroUi.ul.appendChild(li);
    });
  }

  function paintStatus() {
    var live = isLive();
    $("dot").classList.toggle("live", live);
    var txt = "Game not open";
    if (live) {
      var map = String(lastBeat.map || "").replace(/_/g, " ");
      txt = lastBeat.ready && map ? "Connected · " + map : "Connected · in menu";
    }
    $("status-text").textContent = txt;
    paintSafe();
    renderMacros();
  }

  // ------------------------------------------------------------------- init
  function init() {
    build();
    cfg = normalize(null);
    render();

    $("search").addEventListener("input", applySearch);
    $("safe-switch").addEventListener("click", function () {
      if (safeOff) setSafeOff(false); else askSafeOff();     // turning it OFF needs a confirmation
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("modal").hidden) $("m-cancel").click(); });
    $("disable-all").addEventListener("click", function () {
      Object.keys(cfg).forEach(function (id) { cfg[id].on = false; });
      render(); save();
    });

    // window buttons (decorative on a plain tab, functional in the popup window)
    $("btn-close").addEventListener("click", function () { window.close(); });
    $("btn-min").addEventListener("click", function () {
      if (window.chrome && chrome.windows) chrome.windows.getCurrent(function (w) { chrome.windows.update(w.id, { state: "minimized" }); });
    });
    $("btn-max").addEventListener("click", function () {
      if (window.chrome && chrome.windows) chrome.windows.getCurrent(function (w) {
        chrome.windows.update(w.id, { state: w.state === "maximized" ? "normal" : "maximized" });
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.activeElement === $("search")) { $("search").value = ""; applySearch(); }
    });

    if (hasStore) {
      chrome.storage.local.get([CONFIG_KEY, BEAT_KEY, SAFE_KEY, MACROS_KEY], function (r) {
        cfg = normalize(r[CONFIG_KEY]);
        lastBeat = r[BEAT_KEY] || null;
        safeOff = !!(r[SAFE_KEY] && r[SAFE_KEY].off === true);
        macros = Array.isArray(r[MACROS_KEY]) ? r[MACROS_KEY] : [];
        render(); paintStatus();
      });
      chrome.storage.onChanged.addListener(function (changes, area) {
        if (area !== "local") return;
        if (changes[BEAT_KEY]) { lastBeat = changes[BEAT_KEY].newValue; paintStatus(); }
        if (changes[SAFE_KEY]) { safeOff = !!(changes[SAFE_KEY].newValue && changes[SAFE_KEY].newValue.off === true); paintSafe(); }
        if (changes[MACROS_KEY]) { macros = Array.isArray(changes[MACROS_KEY].newValue) ? changes[MACROS_KEY].newValue : []; renderMacros(); }
        if (changes[CONFIG_KEY]) {
          var next = normalize(changes[CONFIG_KEY].newValue);
          if (JSON.stringify(next) !== JSON.stringify(cfg)) { cfg = next; render(); }
        }
      });
    }
    setInterval(paintStatus, 1000);
    paintStatus();
  }
  init();
})();
