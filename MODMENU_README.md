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
Six columns. **Click** a module to toggle it, **right-click** (or the `>` arrow) for its settings,
click a column header to collapse it, use the search box to filter, **Disable all** to turn everything off.
An orange dot next to a module means it counts as a hack (see Auto Safe Mode).

| Column   | Module           | What it does |
|----------|------------------|--------------|
| Movement | Speed *          | Run faster |
| Movement | Steering *       | Turn sharper/gentler |
| Jumping  | Jump Boost *     | Jump higher |
| Jumping  | Long Jump *      | More distance per jump |
| Jumping  | Low Gravity *    | Fall slower |
| Camera   | FOV              | Widen/narrow the view |
| Camera   | Camera Distance  | Pull the camera back or in |
| Camera   | Camera Angle     | Tilt the camera (0-65 degrees) |
| Render   | Outlines         | Wireframe boxes round objects (gold = finish, orange = cones, green = jump pads, purple = drift pads, blue = rest) |
| Render   | Trajectory       | Predicted arc + landing ring |
| Render   | Breadcrumbs      | Fading trail of where you've been |
| Render   | Finish Tracer    | Dashed line and distance to the finish |
| Render   | Fullbright       | Brighter lighting |
| Practice | Checkpoint *     | **C** saves your spot, **V** snaps back to it (click a key button in the settings to rebind) |
| Practice | Info HUD         | Speed, position, run time, grounded/airborne, saving state |
| Practice | Keystrokes       | Shows the keys you're pressing |
| Progress | Unlock Ultrahard * | Opens the Ultrahard cup without the 75% completion requirement |

\* counts as a hack.

## Auto Safe Mode (always on)
Gameplay hacks never write progress. **While any hack is on, and for the rest of any run that used one**:
* cloud sync (`sync_to_cloud`), replay submission (`submit_replay`, `submit_project_replay`) are blocked, and
* new completions are not saved locally either (a locally saved completion would be uploaded by the next sync).

With no hacks on, nothing is touched and the game saves exactly as normal. Reading (leaderboards, replays,
account info) is never blocked. A run stays "tainted" until you restart it or leave the map, so toggling
a hack off right before the finish doesn't help. The banner at the top of the menu shows the current state.
Safe mode has no off switch on purpose.

It protects the three write endpoints above; if the game later adds new ones they would need adding to
`BLOCKED_API_PATHS` in `scripts/modmenu.js`.

## Notes
* Jumping only works in this game while touching a jump pad (and score >= 10), so the jump modules
  only matter on maps that have them.
* Checkpoint teleports you but does not rewind moving platforms or already-triggered map sections.
* Unlock Ultrahard is client-side (one patched line in `classic/app-*.js`, `getGraduationTier`). While it is on,
  nothing you do is saved, so it works as a sandbox for trying the hardest maps.
* Everything is client-side; the mod makes no network requests of its own.

## Files
* `mod/spec.js` - module registry shared by the menu and the game script
* `mod/menu.html|css|js` - the menu window
* `scripts/modmenu.js` - game-side engine (settings, hooks, overlays, Auto Safe Mode)
* `FExtensionBackground.js` - small addition that opens/focuses the menu window
