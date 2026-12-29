# Elipse Rheostat

Elipse Rheostat is a responsive 2D observatory game about tuning conveyor rheostats as an eclipse changes the flow of cargo. Adjust each rail, watch the umbra and penumbra alter cargo speed, and avoid collisions as the tide reverses.

The game is built with plain HTML, CSS, JavaScript, and the Canvas 2D API. It has no package installation or build step, external assets, or runtime dependencies.

## Game modes

- **Tutorial Room** — Learn the rheostat controls, align Rail A to 24 px/s and Rail B to 20 px/s, and keep cargo collision-free until the 45-second danger timer ends.
- **The Split Current** — Coordinate three conveyor rails (A: 32 px/s, B: 44 px/s, C: 38 px/s), survive at least two tide reversals, and avoid cargo contact during the 30-second challenge.
- **Deep Orbit** — An open-ended survival field without a timed win condition. Keep cargo moving safely and avoid collisions for as long as possible.

The solar shadow slows cargo to 70% speed in the penumbra and 35% in the umbra. The collision system warns and automatically brakes when cargo gets too close, but actual contact ends a run. The HUD tracks score, rail speeds, tide, collisions, mission time, and objective progress. Sound effects and ambient audio can be muted.

## Controls

| Action | Control |
| --- | --- |
| Select rails A, B, or C | Click a rail or rheostat panel; press `1`, `2`, or `3` (also `A`, `B`, or `C`) |
| Adjust selected rail | `↑` / `↓` changes speed by 2 px/s |
| Adjust any rail | Use its slider or `−` / `+` buttons |
| Pause or resume | `Escape` or the on-screen controls |
| Restart the current level | Select **Restart** in the game controls |
| Return to the menu | Select **Menu** |
| Toggle sound | Select the sound button |
| Continue the tutorial | Follow the guided steps; use **Skip** to dismiss them |

The controls and game layout adapt to smaller screens. On touch devices, use the on-screen buttons and sliders.

## Run locally

1. Download or clone this repository.
2. Open `index.html` in a modern browser, or serve the project folder locally. For example, with Python installed:

   ```sh
   python -m http.server 8000
   ```

3. Open `http://localhost:8000` in your browser.

No build step is required. Audio starts after the first user interaction to comply with browser autoplay policies. To check JavaScript syntax with Node.js, run `node --check script.js`.

## Deploy with GitHub Pages

The project is static and keeps its CSS and JavaScript references relative, so it can be hosted from a repository subpath without a build workflow.

1. Push the project files to the repository's `master` branch (or use the branch selected for deployment).
2. In GitHub, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select `master` and the `/ (root)` folder, then save.
5. Wait for the Pages deployment to finish. GitHub displays the published URL in the Pages settings; it typically uses `https://<owner>.github.io/<repository>/`.

The included `.nojekyll` file asks GitHub Pages to serve the static project without Jekyll processing.
