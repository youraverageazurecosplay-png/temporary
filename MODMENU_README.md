# Ice Dodo - Mod Menu build

Same Chrome extension as the original, plus `scripts/modmenu.js` (loaded from `index.html`).

## Install
1. Unzip, open `chrome://extensions`, enable **Developer mode**.
2. **Load unpacked** and pick this folder. (The store `key`/`update_url` were removed from
   `manifest.json`, so it installs alongside the original instead of clashing with it.)

## Use
Open the game, press **Insert** (or click the small **MOD** tab). Drag the header to move the panel.

| Option          | What it does |
|-----------------|--------------|
| Speed           | Forward speed multiplier (0.25x-4x) |
| Steering        | Turn-rate multiplier |
| Jump height     | Jump strength multiplier (0.25x-5x) |
| Jump distance   | Forward push of a jump (0.25x-5x) |
| Gravity         | Gravity multiplier (0.1x-2x) |
| Outlines        | Wireframe boxes round every object in range. Gold = finish, orange = cones, green = jump pads, purple = drift pads, blue = everything else. |
| Outline range   | How far away outlines are drawn |
| Trajectory      | Predicted arc + landing ring. Yellow = "if you jump now", pink = current flight |
| Fullbright      | Brighter lighting |

Settings are remembered. Multipliers apply on top of whatever each map sets, so they survive map changes.

## Notes
* Jumping only works in this game while touching a jump pad (and score >= 10), so the jump
  sliders only matter on maps that have them.
* Client-side only; it makes no network calls. Using it on public leaderboards or in
  multiplayer rooms is cheating and could get an account banned - best kept for single-player play.
