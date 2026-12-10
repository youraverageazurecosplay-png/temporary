/* Ice Dodo mod menu: shared module registry.
 * Loaded by BOTH the menu window (mod/menu.html) and the game page (index.html),
 * so the module ids, defaults and the "unsafe" (hack) flags live in one place.
 *
 * unsafe: true  => the module changes how a run plays out or what progress the
 *                  game believes you have. While any unsafe module is on, Auto
 *                  Safe Mode blocks every progress write (see scripts/modmenu.js).
 */
(function (root) {
  "use strict";

  function mult(label, min, max, def) {
    return { key: "value", label: label, type: "slider", min: min, max: max, step: 0.05, def: def, fmt: "x" };
  }

  var categories = [
    { id: "movement", name: "Movement", modules: [
      { id: "speed", name: "Speed", desc: "Run faster than normal.", unsafe: true,
        settings: [mult("Multiplier", 0.25, 4, 1.5)] },
      { id: "steer", name: "Steering", desc: "Turn sharper or gentler.", unsafe: true,
        settings: [mult("Multiplier", 0.25, 3, 1.5)] },
      { id: "gameSpeed", name: "Speedhack", desc: "Run the whole game faster or slower (time scale).", unsafe: true,
        settings: [{ key: "value", label: "Game speed", type: "slider", min: 0.1, max: 5, step: 0.05, def: 2, fmt: "x" }] }
    ]},

    { id: "player", name: "Player", modules: [
      { id: "noclip", name: "Noclip", desc: "Freeze the game's movement, fly with WASD, Space (up), Shift (down), Q/E (turn).", unsafe: true,
        settings: [{ key: "value", label: "Fly speed", type: "slider", min: 0.1, max: 4, step: 0.05, def: 1, fmt: "x" }] },
      { id: "tpFinish", name: "Teleport to Finish", desc: "One key drops you at the finish.", unsafe: true,
        settings: [{ key: "key", label: "Teleport key", type: "key", def: "KeyB" }] },
      { id: "godmode", name: "Godmode", desc: "Can't die. Falling off the map puts you back on solid ground.", unsafe: true,
        settings: [] }
    ]},

    { id: "jumping", name: "Jumping", modules: [
      { id: "autoJump", name: "Auto Jump", desc: "Holds the jump key for you, so you jump the moment you touch a pad.", unsafe: true, settings: [] },
      { id: "jumpBoost", name: "Jump Boost", desc: "Jump higher off jump pads.", unsafe: true,
        settings: [mult("Height", 0.25, 5, 1.5)] },
      { id: "longJump", name: "Long Jump", desc: "Carry more distance per jump.", unsafe: true,
        settings: [mult("Distance", 0.25, 5, 1.5)] },
      { id: "lowGravity", name: "Low Gravity", desc: "Fall slower, float longer.", unsafe: true,
        settings: [mult("Gravity", 0.1, 2, 0.6)] }
    ]},

    { id: "camera", name: "Camera", modules: [
      { id: "fov", name: "FOV", desc: "Widen or narrow the view.",
        settings: [mult("Field of view", 0.6, 2, 1.25)] },
      { id: "zoom", name: "Zoom", desc: "Hold a key to zoom the camera in.",
        settings: [
          { key: "key", label: "Zoom key (hold)", type: "key", def: "KeyZ" },
          { key: "value", label: "Zoom", type: "slider", min: 1.5, max: 8, step: 0.1, def: 3, fmt: "x" }
        ] },
      { id: "cameraDistance", name: "Camera Distance", desc: "Pull the camera back or in.",
        settings: [{ key: "value", label: "Distance", type: "slider", min: 1, max: 5, step: 0.05, def: 3.2, fmt: "num" }] },
      { id: "cameraAngle", name: "Camera Angle", desc: "Tilt the camera up or down.",
        settings: [{ key: "value", label: "Angle", type: "slider", min: 0, max: 65, step: 1, def: 30, fmt: "deg" }] }
    ]},

    { id: "render", name: "Render", modules: [
      { id: "outlines", name: "Outlines", desc: "Outline the real edges of nearby objects (visual only).",
        settings: [{ key: "range", label: "Range", type: "slider", min: 30, max: 400, step: 5, def: 150, fmt: "int" }] },
      { id: "trajectory", name: "Trajectory", desc: "Predicted path and landing marker.", settings: [] },
      { id: "trail", name: "Breadcrumbs", desc: "Fading trail of where you've been.",
        settings: [{ key: "length", label: "Length", type: "slider", min: 30, max: 600, step: 10, def: 240, fmt: "int" }] },
      { id: "finishTracer", name: "Finish Tracer", desc: "Line and distance to the finish.", settings: [] },
      { id: "noFog", name: "No Fog", desc: "Remove distance fog so you can see further.", settings: [] },
      { id: "noParticles", name: "Hide Particles", desc: "Hide exhaust and effect particles.", settings: [] },
      { id: "wireframe", name: "Wireframe", desc: "Draw the whole scene as wireframe.", settings: [] },
      { id: "fullbright", name: "Fullbright", desc: "Brighter lighting.", settings: [] }
    ]},

    { id: "practice", name: "Practice", modules: [
      { id: "checkpoint", name: "Checkpoint", desc: "Save the whole game state, snap back to it.", unsafe: true,
        settings: [
          { key: "saveKey", label: "Save key", type: "key", def: "KeyC" },
          { key: "loadKey", label: "Load key", type: "key", def: "KeyV" }
        ] },
      { id: "quickRestart", name: "Quick Restart", desc: "One key restarts the map instantly.",
        settings: [{ key: "key", label: "Restart key", type: "key", def: "KeyT" }] },
      { id: "autoRestart", name: "Auto Restart", desc: "Restart automatically a moment after every death.", settings: [] },
      { id: "frameStep", name: "Frame Step", desc: "Freeze the game and advance it one frame at a time.", unsafe: true,
        settings: [
          { key: "freezeKey", label: "Freeze / resume key", type: "key", def: "KeyG" },
          { key: "stepKey", label: "Step key (hold to repeat)", type: "key", def: "KeyH" }
        ] },
      { id: "screenshot", name: "Screenshot", desc: "Save a PNG of the game view with one key.",
        settings: [{ key: "key", label: "Screenshot key", type: "key", def: "F2" }] },
      { id: "infoHud", name: "Info HUD", desc: "Speed, position and run time.", settings: [] },
      { id: "keystrokes", name: "Keystrokes", desc: "Shows the keys you're pressing.", settings: [] }
    ]},

    { id: "macros", name: "Macros", modules: [
      { id: "macro", name: "Macro Recorder", desc: "Record a run's inputs and play them back frame by frame. Only finished runs are saved; Checkpoints rewind the recording.",
        settings: [
          { key: "recKey", label: "Record / stop key", type: "key", def: "KeyJ" },
          { key: "playKey", label: "Play / stop key", type: "key", def: "KeyK" }
        ], custom: "macros" },
      { id: "pathfinder", name: "Pathfinder", desc: "Plans a route to the finish (moving platforms, cones, pads) and saves it as a macro.",
        settings: [
          { key: "genKey", label: "Generate / cancel key", type: "key", def: "KeyN" },
          { key: "time", label: "Time budget (seconds)", type: "slider", min: 30, max: 1800, step: 10, def: 300, fmt: "num" }
        ], custom: "pathfinder" }
    ]},

    { id: "progress", name: "Progress", modules: [
      { id: "unlockUltrahard", name: "Unlock Ultrahard", desc: "Open the Ultrahard cup without the 75% requirement. Finish the maps legitimately and they save normally.",
        settings: [] },
      { id: "unlockIcons", name: "Unlock Icons", desc: "Unlock every skin/icon without earning it. Cosmetic only; progress still saves normally.",
        settings: [] }
    ]}
  ];

  var index = {}, unsafeIds = [];
  categories.forEach(function (c) {
    c.modules.forEach(function (m) {
      index[m.id] = m;
      if (m.unsafe) unsafeIds.push(m.id);
    });
  });

  root.IceDodoModSpec = {
    configKey: "iceDodoMod.config",
    beatKey: "iceDodoMod.heartbeat",
    macrosKey: "iceDodoMod.macros",
    cmdKey: "iceDodoMod.cmd",
    safeKey: "iceDodoMod.safeMode",
    categories: categories,
    unsafeIds: unsafeIds,
    find: function (id) { return index[id] || null; },
    settingDef: function (id, key) {
      var m = index[id];
      if (!m) return null;
      for (var i = 0; i < m.settings.length; i++) if (m.settings[i].key === key) return m.settings[i];
      return null;
    },
    defaultOf: function (id, key) {
      var s = this.settingDef(id, key);
      return s ? s.def : undefined;
    },
    // Keys the game itself uses; the Checkpoint and Macro binds may not use them.
    reservedKeys: ["KeyA", "KeyD", "KeyW", "KeyS", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown",
                   "Space", "ShiftLeft", "ShiftRight", "KeyR", "KeyP", "KeyX", "KeyQ", "KeyE", "Tab", "Escape"]
  };
})(typeof self !== "undefined" ? self : window);
