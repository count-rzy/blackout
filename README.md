# DEAD SIGNAL

![DEAD SIGNAL title screen with the radio tower above Relay 07](docs/dead-signal.jpg)

Relay 07 has gone silent. Follow the gravel road through the forest, recover three fuses and get one last transmission out on **87.6 MHz**.

A small first-person horror game for desktop browsers, built with HTML, CSS, vanilla JavaScript and Three.js. The world, low-resolution textures, night sky and sound are generated locally. **HORROR-02 · The Listener** adds three field puzzles and one scripted encounter. Audio uses local synthesis, with no microphone access.

## Run locally

Serve the repository root with any static HTTP server. For example, with Python 3 on Windows run

```powershell
py -3 -m http.server 8000 --bind 127.0.0.1
```

On macOS or Linux, use `python3` in place of `py -3`. With Node.js you can also use `npx --yes http-server . -a 127.0.0.1 -p 8000` (the first run may download the server).

Open [http://127.0.0.1:8000](http://127.0.0.1:8000) in a WebGL-capable desktop browser and click **Start Game**. The ES modules require HTTP. Three.js is bundled locally, so the game itself needs no install, build or internet connection.

## Controls

| Input | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Look around |
| Shift | Hold to run |
| Space | Jump |
| A / D or left / right | Select a digit or tune the receiver |
| W / S or up / down | Change the selected digit |
| Q | Leave a note, lock or receiver |
| E | Interact, close a note, confirm a setting or retry when prompted |
| Esc | Release the pointer, pause and review your objective |

The flashlight is always equipped. Click the game to recapture the pointer, or hold the left mouse button and drag to look if pointer lock is unavailable. You can pause even during the final transmission. Toggle sound from the title or pause screen. Expect brief light flickers and sudden radio noise.

## Gameplay

1. Follow the road to Relay 07. Search in any order. Read the shift log in the **archive**, work the valves at the **pump house** along the blue trail, and route power at the **service yard** along the amber trail. Look for maintenance plates and face the control you want to use.
2. Recover each unlocked cartridge. A pulsing glow and stereo chirp identify an exposed fuse. Failed puzzle attempts can be retried immediately.
3. With all three fuses, restore power in the right wing. Pay attention to the lights and instructions. If caught, retry the encounter without losing your fuses.
4. Follow the white lights behind the station to the tower. Tune for maximum signal, lock each carrier and send the transmission.

The design target is 15–25 minutes for first-time exploration. A direct route can be much quicker. Progress lasts for the current page session. **Play Again** starts a fresh run.

## Project structure

| Path | Responsibility |
| --- | --- |
| `index.html`, `style.css` | Game canvas, menus, prompts and HUD |
| `src/main.js` | Render loop, input, objectives and pause state |
| `src/equipment.js`, `src/puzzles.js` | Interactive machinery, puzzle state and receiver logic |
| `src/reader.js`, `src/listener.js` | Notes and instrument displays, timed encounter |
| `src/events.js` | Scripted scares, light and sound progression, final camera sequence |
| `src/player.js` | Movement, collision and interaction sight lines |
| `src/geometry.js` | Shared building blocks, instancing, lights and signs |
| `src/forest.js` | Seeded forest, paths and terrain details |
| `src/site.js`, `src/depots.js` | Station, tower, outbuildings and pickups |
| `src/art.js`, `src/audio.js` | Procedural artwork, sky, effects and Web Audio cues |
| `vendor/` | Three.js 0.160.1 ES module and its [MIT license](vendor/LICENSE) |

## Logic checks

Run `node --test game.test.mjs` with Node.js 24. No packages are needed. These checks cover movement, collisions, puzzle retries, tuning and encounter recovery. Browser playtesting is still needed for visuals, audio and navigation.
