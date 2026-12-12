# DEAD SIGNAL

![DEAD SIGNAL title screen with the radio tower above Relay 07](docs/dead-signal.jpg)

Relay 07 has gone silent. Follow the gravel road through the forest, recover three fuses and get one last transmission out on **87.6 MHz**.

A small first-person horror game for desktop browsers, built with HTML, CSS, vanilla JavaScript and Three.js. The world, low-resolution textures, night sky and sound are generated locally. **HORROR-03 · The Last Five Lights** adds eight mandatory encounters to the three field puzzles and radio-room sweep. Five flashes. One life. Audio uses local synthesis, with no microphone access.

## Run locally

With Node.js 24 installed, run from the repository root

```sh
npm start
```

Open [http://127.0.0.1:5174](http://127.0.0.1:5174) in a desktop WebGL browser. Click **Начать игру** or select **English → Start Game**. Any static HTTP server also works, for example `python -m http.server 5174 --bind 127.0.0.1`. The ES modules require HTTP. Three.js is bundled locally, so the game itself needs no install, build or internet connection.

## Controls

| Input | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Look around |
| Right mouse button | Spend one flash |
| Alt + Enter | Toggle native fullscreen |
| Shift | Hold to run |
| Space | Jump |
| A / D or left / right | Select a digit or tune the receiver |
| W / S or up / down | Change the selected digit |
| Q | Leave a note, lock or receiver |
| E | Interact, close a note, confirm a setting |
| Esc | Release the pointer, pause and review your objective |

The flashlight only fires on a new right click. The five segments in the top right are your entire supply. Nothing recharges them. Click the game to recapture the pointer, or hold the left mouse button and drag to look if pointer lock is unavailable. You can pause even during the final transmission. Use the title or pause menu to change sound, language, fullscreen and optional directional warnings. Language (Russian by default), warnings and automatic fullscreen on start are stored locally when available. Browsers can deny fullscreen or capture. Esc can release both. Expect brief light flickers and sudden radio noise.

## Gameplay

- **Two low pulses** mean a frontal attack. Face the figure and flash once before contact. A miss uses a charge. Save all five for the five frontal attacks.
- **Three piercing notes** come from behind. Turn and look at the figure within 4.5–4.8 seconds. These three attacks need no light.
- Quiet distant sightings are not attacks. Use the sounds or enable directional captions.

1. Follow the road to Relay 07. Search in any order. Read the shift log in the **archive**, work the valves at the **pump house** along the blue trail, and route power at the **service yard** along the amber trail. Look for maintenance plates and face the control you want to use.
2. Recover each unlocked cartridge. A pulsing glow and stereo chirp identify an exposed fuse. Failed puzzle attempts can be retried immediately.
3. With all three fuses, restore power in the right wing. Pay attention to the lights and instructions. Hide behind the radio desk and stay quiet in the blue zone. If interference blocks the panel or the transmitter, walk back onto the open trail and look along it. Pending encounters wait for a clear approach.
4. Follow the white lights behind the station to the tower. Tune for maximum signal, lock each carrier and send the transmission.

The design target is 15–25 minutes for first-time exploration. A direct route can be much quicker. Getting caught ends the run, including during the acoustic sweep. **Restart** and **Play Again** both start from the forest with all five charges. There are no saves or checkpoints.

## Project structure

| Path | Responsibility |
| --- | --- |
| `index.html`, `style.css` | Game canvas, menus, prompts and HUD |
| `src/main.js` | Render loop, input, objectives and pause state |
| `src/equipment.js`, `src/puzzles.js` | Interactive machinery, puzzle state and receiver logic |
| `src/reader.js`, `src/listener.js` | Notes and instrument displays, timed encounter |
| `src/director.js` | Attack milestones, line of sight, charge budget and responses |
| `src/display.js`, `src/locale.js` | Capture, fullscreen, preferences and RU/EN text including 3D signs |
| `src/events.js` | Scripted scares, light and sound progression, final camera sequence |
| `src/player.js` | Movement, collision and interaction sight lines |
| `src/geometry.js` | Shared building blocks, instancing, lights and signs |
| `src/forest.js` | Seeded forest, paths and terrain details |
| `src/site.js`, `src/depots.js` | Station, tower, outbuildings and pickups |
| `src/art.js`, `src/audio.js` | Procedural artwork, sky, effects and Web Audio cues |
| `vendor/` | Three.js 0.160.1 ES module and its [MIT license](vendor/LICENSE) |

## Verification

Use Node.js 24 and npm. The game has no runtime dependencies to install. The test suite uses the locked Playwright Core dev dependency. Install a desktop Google Chrome in its standard location for the default headless tests.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run smoke
npm run journey
node tests/pump.mjs
node tests/performance.mjs
```

- `npm test` runs the Node logic, movement, puzzle and translation suites. Expect zero failures. GitHub Actions also checks module syntax and runs the journey in Chrome on Ubuntu for pushes to the feature branch and PRs to main.
- Smoke exercises language persistence, fullscreen and refusal, pause/focus loss, sound, both deaths and restart. Journey includes smoke, then plays through the Russian route with keyboard and relative mouse events, checks a live language switch, eight distinct attacks, zero charges, the console, transmission and replay. Expect PASS messages and exit code 0.
- The driver injects a fixed encounter random source and steps the real game loop in 50 ms increments, rendering selected frames. Tests never set progress. All browser sessions are isolated and headless. Native pointer capture is stubbed before load to protect the desktop cursor. These tests cover lock events and drag fallback, not OS integration, human reaction time or perceived audio quality. Native fullscreen availability is printed separately. No test controls are served by `npm start`.
- Pump compares red pixel counts at fixed poses (below 6,500 at 1280×720). For reference run `node tests/pump.mjs --before` with Git and commit `086fb61` available. It serves the historical modules in memory and hides individual lights in control frames. Screenshots stay under ignored `.qa/`.
- The performance check keeps normal animation frames at 1280×720 and prints the GPU, FPS and P95 frame interval in ms over a ten-second approach with one flash. Run on a quiet desktop. Results depend on GPU acceleration, screen refresh rate and load.

Optional local PowerShell checks with installed Edge and Playwright's compatible Firefox build, one at a time

```powershell
$env:BROWSER = 'msedge'
npm run smoke
$env:PLAYWRIGHT_BROWSERS_PATH = "$pwd\.qa\browsers"
npx --no-install playwright-core install firefox
$env:BROWSER = 'firefox'
npm run smoke
Remove-Item Env:BROWSER
```

Firefox needs WebGL support in headless mode. CI runs Chrome only. For Chromium without system Chrome, install the matching browser with `npx --no-install playwright-core install chromium` and set `BROWSER=chromium`.
