# Ice Dodo - Mod Menu build

Same Chrome extension as the original. The game page is untouched/plain; the mod menu is its
own glass-style window.

## Install
1. Open `chrome://extensions`, enable **Developer mode**.
2. **Load unpacked** and pick this folder. (The store `key`/`update_url` were removed from
   `manifest.json`, so it installs alongside the original instead of clashing with it.)

## Open the menu
* Press **Tab** while the game is focused (ignored while typing in a text field), or
* Press **Alt+Shift+M** from anywhere in Chrome (change it at `chrome://extensions/shortcuts`).

Pressing either again just focuses the existing window.

## Using it (Meteor Client style)
Three columns - **Movement**, **Jumping**, **Render**.
* **Click** a module to toggle it.
* **Right-click** it (or press the `>` arrow) to open its settings.
* Click a column header to collapse it. Use the search box to filter. **Disable all** turns everything off.
* The bottom-left dot is green while a game tab is open and connected.

| Module      | What it does | Setting |
|-------------|--------------|---------|
| Speed       | Run faster | Multiplier |
| Steering    | Turn sharper/gentler | Multiplier |
| Jump Boost  | Jump higher | Height |
| Long Jump   | More distance per jump | Distance |
| Low Gravity | Fall slower | Gravity |
| Outlines    | Wireframe boxes round objects (gold = finish, orange = cones, green = jump pads, purple = drift pads, blue = rest) | Range |
| Trajectory  | Predicted arc + landing ring (yellow = "if you jump now", pink = current flight) | - |
| Fullbright  | Brighter lighting | - |

Settings persist. Multipliers apply on top of whatever each map sets, so they survive map changes.

## Files
* `scripts/modmenu.js` - game-side engine (reads settings, hooks the game, draws overlays)
* `mod/menu.html|css|js` - the menu window
* `FExtensionBackground.js` - small addition that opens/focuses the menu window

## Notes
* Jumping only works in this game while touching a jump pad (and score >= 10), so the jump
  modules only matter on maps that have them.
* Client-side only; no network calls. Using it on public leaderboards or in multiplayer rooms
  is cheating and could get an account banned - best kept for single-player play.
