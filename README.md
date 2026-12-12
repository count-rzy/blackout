# DEAD SIGNAL

![DEAD SIGNAL title screen with the radio tower above Relay 07](docs/dead-signal.jpg)

Relay 07 has gone silent. Follow the gravel road through the forest, recover three fuses and get one last transmission out on **87.6 MHz**.

A small first-person horror game for desktop browsers, built with HTML, CSS, vanilla JavaScript and Three.js. The world, low-resolution textures, night sky and sound are generated locally. The scares are scripted. Nothing chases you.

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
| E | Use the object in front of you when prompted |
| Esc | Release the pointer, pause and review your objective |

The flashlight is always equipped. Click the game to recapture the pointer, or hold the left mouse button and drag to look if pointer lock is unavailable. You can pause even during the final transmission. Toggle sound from the title or pause screen. Expect brief light flickers and sudden radio noise.

## Gameplay

1. Follow the gravel tracks and red trail lights to the archive, pump house and service yard. Search in any order. Nearby fuses cast a pulsing blue glow and emit a two-note stereo chirp. Get close and face the cartridge to collect it.
2. Return to the main power panel in the right wing of the station. Once the counter reads **3/3**, press **E** to restore power.
3. Follow the path around the station to the tower. Activate its transmitter and wait for the reply.

Allow roughly 10–15 minutes for exploration. A direct route can be quicker. Progress lasts for the current page session. **Play Again** starts a fresh run.

## Project structure

| Path | Responsibility |
| --- | --- |
| `index.html`, `style.css` | Game canvas, menus, prompts and HUD |
| `src/main.js` | Render loop, input, objectives and pause state |
| `src/events.js` | Scripted scares, light and sound progression, final camera sequence |
| `src/player.js` | Movement, collision and interaction sight lines |
| `src/geometry.js` | Shared building blocks, instancing, lights and signs |
| `src/forest.js` | Seeded forest, paths and terrain details |
| `src/site.js`, `src/depots.js` | Station, tower, outbuildings and pickups |
| `src/art.js`, `src/audio.js` | Procedural artwork, sky, effects and Web Audio cues |
| `vendor/` | Three.js 0.160.1 ES module and its [MIT license](vendor/LICENSE) |
