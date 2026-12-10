# Ice Dodo - Mod Menu build

Same Chrome extension as the original. The game page is plain; the mod menu is its own
glass-style window, laid out like Meteor Client's ClickGUI.

## Install
1. Download the zip from the **Releases** page and unzip it (or clone this branch).
2. Open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked** and pick the folder.
   (The store `key`/`update_url` were removed from `manifest.json`, so it installs alongside the original.)

## Open the menu
* Press **Tab** while the game is focused (ignored while typing in a text field), or
* **Alt+Shift+M** from anywhere in Chrome (change it at `chrome://extensions/shortcuts`).

Pressing either again just focuses the existing window.

## Using it
Eight columns. **Click** a module to toggle it, **right-click** (or the `>` arrow) for its settings,
click a column header to collapse it, use the search box to filter, **Disable all** to turn everything off.
An orange dot next to a module means it counts as a hack (see Auto Safe Mode).

| Column   | Module           | What it does |
|----------|------------------|--------------|
| Movement | Speed *          | Run faster |
| Movement | Steering *       | Turn sharper/gentler |
| Movement | Speedhack *      | Game speed / time scale, 0.1x to 5x (also useful as slow motion for practice) |
| Player   | Noclip *         | Freezes the game's movement, physics and death checks. Fly with **WASD**, **Space** up, **Shift** down, **Q/E** turn |
| Player   | Teleport to Finish * | **B** drops you on top of the finish |
| Player   | Godmode *        | Can't die. Falling out of the map puts you back on the last solid spot. **R** still self-destructs |
| Jumping  | Auto Jump *      | Holds the jump key for you so you jump the moment you touch a pad |
| Jumping  | Jump Boost *     | Jump higher |
| Jumping  | Long Jump *      | More distance per jump |
| Jumping  | Low Gravity *    | Fall slower |
| Camera   | FOV              | Widen/narrow the view |
| Camera   | Zoom             | Hold **Z** to zoom the camera in (amount adjustable) |
| Camera   | Camera Distance  | Pull the camera back or in |
| Camera   | Camera Angle     | Tilt the camera (0-65 degrees) |
| Render   | Outlines         | Outlines the real edges of nearby objects (visual only: gold = finish, orange = cones, green = jump pads, purple = drift pads, blue = rest) |
| Render   | Trajectory       | Predicted arc + landing ring |
| Render   | Breadcrumbs      | Fading trail of where you've been |
| Render   | Finish Tracer    | Dashed line and distance to the finish |
| Render   | No Fog           | Removes distance fog |
| Render   | Hide Particles   | Hides exhaust and effect particles |
| Render   | Wireframe        | Draws the whole scene as wireframe |
| Render   | Fullbright       | Brighter lighting |
| Practice | Checkpoint *     | **C** saves the whole game state, **V** restores it (rebind in the settings) |
| Practice | Quick Restart    | **T** restarts the map instantly |
| Practice | Auto Restart     | Restarts by itself a moment after each death |
| Practice | Frame Step *     | **G** freezes / resumes the game, **H** advances one frame (hold to repeat) |
| Practice | Screenshot       | **F2** downloads a PNG of the game view |
| Practice | Info HUD         | Speed, position, run time, grounded/airborne, saving state |
| Practice | Keystrokes       | Shows the keys you're pressing |
| Macros   | Macro Recorder   | **J** restarts the map and records your inputs. Recording keeps going through deaths and restarts (each restart begins a fresh attempt). It stops and saves when you reach the finish or press **J** again; leaving the map cancels it. Loading a Checkpoint during a recording rewinds the recording to that moment. **K** restarts and plays the latest macro for the map back. The settings panel lists macros with Play / Export / Delete / Import |
| Macros   | Pathfinder       | **N** (or the Generate button in the settings) plans a route to the finish and saves it as a macro. See below |
| Progress | Unlock Icons     | Unlocks every skin/icon in the Skins page (cosmetic only; not a hack, progress saves normally) |
| Progress | Unlock Ultrahard | Opens the Ultrahard cup without the 75% requirement. **Not a hack**: finish the maps legitimately and they save normally |

\* counts as a hack.

### Macros
The game takes every input from one controls object and counts frames, so a macro is the list of frames
where L/R/U/D changed. Playback overwrites that object each frame and ignores your keyboard until it ends.
Because the game is frame-based, playback follows the recorded path exactly (verified frame by frame). Recording
alone is not a hack. **Playing a macro back is**, and taints the run. Macros are stored in the extension's local storage
and can be exported to / imported from `.json` files.

### Pathfinder
Generates a macro that drives the map to the finish. It uses the game itself as the simulator: the live game is frozen
and its own per-frame logic (objects, player, physics) is stepped without rendering, so moving platforms, cones, killers,
jump pads and drift pads are handled by the real engine, not by a guess.
1. It scans the scene and builds a grid of the walkable surfaces (moving platforms are sampled over time), then runs
   Dijkstra from the finish with penalties around cones and killers to get a guide path.
2. A pure-pursuit controller follows that path inside the simulator.
3. When a simulated run dies it rewinds to an earlier snapshot and searches short input segments (lateral offsets,
   hard turns, jumps), accepting a fix only if it also survives a slightly nudged start (the physics isn't bit-exact).
4. The route is replayed from a fresh map until a pass needs no repairs; only then is it marked verified. The macro appears in the
   Macro Recorder list as "Pathfinder · <map>"; play it with the play key (K), which counts as a hack like any playback.

The slider sets a time budget. Planning is CPU-heavy (the game's physics runs ~3x per frame): expect seconds to minutes depending on the
map and your machine. Press N again (or Cancel) to stop. Limits: it follows one route, doesn't use triggers/teleports on purpose,
and tricks that need frame-perfect jumps may not be found ("Stuck at frame N"). Maps that use `Math.random` for gameplay can't be reproduced.
Tested end to end on the Welcome Map (generated macro reached the finish in the real game).

### Speedhack
Runs the game's logic several times (or skips it) per rendered frame, so timers and physics stay consistent.

## Auto Safe Mode
Gameplay hacks never write progress. **While any hack is on, while a macro is playing back, and for the rest of any
run that used one**:
* cloud sync (`sync_to_cloud`), replay submission (`submit_replay`, `submit_project_replay`) are blocked, and
* new completions are not saved locally either (a locally saved completion would be uploaded by the next sync).

With no hacks on, nothing is touched and the game saves exactly as normal. Reading (leaderboards, replays,
account info) is never blocked. A run stays "tainted" until you restart it or leave the map, so toggling
a hack off right before the finish doesn't help. The banner at the top of the menu shows the current state.

**The switch on the banner turns Auto Safe Mode off, at your own risk.** It is on by default, turning it off needs a
confirmation, and the banner turns red while it is off. With it off, hacked runs (Noclip, Godmode, Speedhack, macros,
speed/jump changes, checkpoints) **can be uploaded to the public leaderboard**, which can get your account banned and is
unfair to other players. Turning it back on takes effect immediately.

It protects the three write endpoints above; if the game later adds new ones they would need adding to
`BLOCKED_API_PATHS` in `scripts/modmenu.js`.

## Notes
* Jumping only works in this game while touching a jump pad (and score >= 10), so the jump modules
  only matter on maps that have them.
* Checkpoint snapshots the frame counter, player pose and velocity, camera, the movement/jump/drift managers,
  the map script's own number fields and the transform of every object in the scene (platforms and movers are
  put back). State a map script keeps in private closures can't be seen from outside, so unusual maps may not
  rewind perfectly.
* Outlines use Babylon's built-in edge renderer. It only changes how a mesh is drawn, never its position, scale or physics.
  Mod changes are applied to the live game without `cc.refresh()`, which used to re-apply the player's scaling and nudge it.
* Unlock Ultrahard is client-side (one patched line in `classic/app-*.js`, `getGraduationTier`).
* The game's own "anti copycat" timing (derived from the extension id) is untouched, so this unpacked build's
  timing may differ from the official extension's.
* Everything is client-side; the mod makes no network requests of its own.

## Game patches
Five small hooks in `classic/app-*.js`, each a no-op unless the mod defines the matching `window.__iceDodo*` function:
`getGraduationTier` (Ultrahard), `gotoEnding` (Godmode), `FPlayerManager.onFrame` (Noclip) and `onRenderLoop`
(Speedhack ticks + macro input). `gotoEnding` also records the result instead of ending the run while the Pathfinder simulates.

## Files
* `mod/spec.js` - module registry shared by the menu and the game script
* `mod/menu.html|css|js` - the menu window
* `scripts/modmenu.js` - game-side engine (settings, hooks, overlays, Auto Safe Mode)
* `FExtensionBackground.js` - small addition that opens/focuses the menu window


### Toolbar icon

This build uses a black-hole (void) toolbar icon (`assets/icons/mod*.png`) so it can be told apart from the original extension.
