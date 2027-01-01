# G1682 — Vent-Steam Aperture

Single-screen 2D HTML5 Canvas/JS platformer set across geothermal geyser basins.

## Objective
Operate vent-steam aperture rigs to iris-focus shutter blades and capture sharp silhouettes before ambient light fades, while alternating between **HIGH-FRICTION** and **ZERO-FRICTION** states before eruption pressure cycles block the route.

## Controls
- **Move**: `A` / `D` or `←` / `→`
- **Jump**: `W` / `Space` or `↑`
- **Iris-Focus Rig**: Hold `E` (or tap `E` / click & hold rig on canvas)
- **Toggle Friction State**: `Q` (or click `FRICTION` in the HUD)
- **Retry Current Basin**: `R` or `RETRY` button
- **Mute / Unmute Audio**: `M` or `SOUND: ON/OFF` button

## Winning Steps
1. **Basin I — Guided Starter (Calm Shelf)**: Practice moving onto platforms and holding `E` (or clicking the rig) to close the iris shutter blades and capture all 3 silhouettes before light fades.
2. **Basin II — Caldera Span**: Click `NEXT BASIN`. Alternate between `ZERO-FRICTION` (`Q`) to glide across wide gaps during geyser recovery windows and `HIGH-FRICTION` (`Q`) to brake on platforms and focus each rig before pressure tremors force repositioning.
3. **Basin III — Crown Vent**: Navigate three staggered eruption cycles and capture all 3 silhouettes before light reaches zero.

## AI Assistance & Team Changes
- Built with Antigravity AI assistance across iterative milestones: project setup, 960×540 responsive canvas layout & pointer mapping, Geyser Aperture scene art, interactive rig state objects, unified keyboard/pointer controls, Level 1 scoring & HUD, Level 2 layout & eruption hazard phases, difficulty tuning, motion feedback, Web Audio cues, and level flow.

## Open Issues
- Interactive browser verification (`chrome_devtools` MCP) could not be executed in the build environment; verify `index.html` in a local browser before committing `G1682 Release check`.
