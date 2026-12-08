/* Ice Dodo mod menu window: Meteor-style category columns with module toggles. */
(function () {
  "use strict";

  var CONFIG_KEY = "iceDodoMod.config";
  var BEAT_KEY = "iceDodoMod.heartbeat";

  var ICONS = {
    movement: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    jumping: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    render: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'
  };
  var GEAR = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>';

  // Module ids must match the ones scripts/modmenu.js reads (applyConfig).
  var CATEGORIES = [
    { id: "movement", name: "Movement", modules: [
      { id: "speed", name: "Speed", desc: "Run faster than normal.",
        settings: [{ key: "value", label: "Multiplier", min: 0.25, max: 4, step: 0.05, def: 1.5, fmt: "x" }] },
      { id: "steer", name: "Steering", desc: "Turn sharper or gentler.",
        settings: [{ key: "value", label: "Multiplier", min: 0.25, max: 3, step: 0.05, def: 1.5, fmt: "x" }] }
    ]},
    { id: "jumping", name: "Jumping", modules: [
      { id: "jumpBoost", name: "Jump Boost", desc: "Jump higher off jump pads.",
        settings: [{ key: "value", label: "Height", min: 0.25, max: 5, step: 0.05, def: 1.5, fmt: "x" }] },
      { id: "longJump", name: "Long Jump", desc: "Carry more distance per jump.",
        settings: [{ key: "value", label: "Distance", min: 0.25, max: 5, step: 0.05, def: 1.5, fmt: "x" }] },
      { id: "lowGravity", name: "Low Gravity", desc: "Fall slower, float longer.",
        settings: [{ key: "value", label: "Gravity", min: 0.1, max: 2, step: 0.05, def: 0.6, fmt: "x" }] }
    ]},
    { id: "render", name: "Render", modules: [
      { id: "outlines", name: "Outlines", desc: "Wireframe boxes around objects.",
        settings: [{ key: "range", label: "Range", min: 30, max: 400, step: 5, def: 150, fmt: "int" }] },
      { id: "trajectory", name: "Trajectory", desc: "Predicted path and landing marker.", settings: [] },
      { id: "fullbright", name: "Fullbright", desc: "Brighter lighting.", settings: [] }
    ]}
  ];

  var hasStore = !!(window.chrome && chrome.storage && chrome.storage.local);
  var cfg = {};
  var refs = {};   // module id -> { root, switchRow, inputs: {key: {input,val}} }
  var panels = [];

  function $(id) { return document.getElementById(id); }
  function h(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function fmtVal(s, v) { return s.fmt === "int" ? String(Math.round(v)) : Number(v).toFixed(2) + "×"; }

  // ---------------------------------------------------------------- config
  function normalize(raw) {
    var out = {};
    CATEGORIES.forEach(function (c) { c.modules.forEach(function (m) {
      var r = (raw && raw[m.id]) || {};
      var o = { on: !!r.on };
      m.settings.forEach(function (s) {
        var v = r[s.key];
        o[s.key] = typeof v === "number" && isFinite(v) ? Math.min(s.max, Math.max(s.min, v)) : s.def;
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
        '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + ICONS[cat.id] + "</svg>" +
        "<span>" + cat.name + '</span><span class="badge">0</span>');
      head.title = "Click to collapse";
      head.addEventListener("click", function () { panel.classList.toggle("collapsed"); });
      var list = h("div", "mods");

      cat.modules.forEach(function (m) {
        var root = h("div", "module");
        var row = h("div", "row");
        var text = h("div", "text", '<div class="name">' + m.name + '</div><div class="desc">' + m.desc + "</div>");
        row.appendChild(text);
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
            var wrap = h("div", "setting");
            var val = h("span", "val");
            wrap.appendChild(h("div", "top", "<span>" + s.label + "</span>")).appendChild(val);
            var input = h("input");
            input.type = "range"; input.min = s.min; input.max = s.max; input.step = s.step;
            input.addEventListener("input", function () {
              cfg[m.id][s.key] = parseFloat(input.value);
              paintInput(s, input, val);
              save();
            });
            wrap.appendChild(input);
            box.appendChild(wrap);
            ref.inputs[s.key] = { input: input, val: val, def: s };
          });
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
        i.input.value = c[k];
        paintInput(i.def, i.input, i.val);
      });
    }); });
    panels.forEach(function (p) {
      var n = p.cat.modules.filter(function (m) { return cfg[m.id].on; }).length;
      p.badge.textContent = n;
      p.badge.classList.toggle("some", n > 0);
    });
    $("count").textContent = total + (total === 1 ? " module on" : " modules on");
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

  // ------------------------------------------------------------ game status
  var lastBeat = null;
  function paintStatus() {
    var live = lastBeat && Date.now() - lastBeat.t < 5000;
    $("dot").classList.toggle("live", !!live);
    var txt = "Game not open";
    if (live) {
      var map = String(lastBeat.map || "").replace(/_/g, " ");
      txt = lastBeat.ready && map ? "Connected · " + map : "Connected · in menu";
    }
    $("status-text").textContent = txt;
  }

  // ------------------------------------------------------------------- init
  function init() {
    build();
    cfg = normalize(null);
    render();

    $("search").addEventListener("input", applySearch);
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
      chrome.storage.local.get([CONFIG_KEY, BEAT_KEY], function (r) {
        cfg = normalize(r[CONFIG_KEY]);
        lastBeat = r[BEAT_KEY] || null;
        render(); paintStatus();
      });
      chrome.storage.onChanged.addListener(function (changes, area) {
        if (area !== "local") return;
        if (changes[BEAT_KEY]) { lastBeat = changes[BEAT_KEY].newValue; paintStatus(); }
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
