# DEAD SIGNAL

<div align="center">

[![СКАЧАТЬ DEAD SIGNAL](https://img.shields.io/badge/%D0%A1%D0%9A%D0%90%D0%A7%D0%90%D0%A2%D0%AC-DEAD%20SIGNAL-c23b36?style=for-the-badge&logo=github&logoColor=white)](https://github.com/count-rzy/blackout/archive/refs/heads/main.zip)

**Windows 11:** Download ZIP / Скачайте ZIP → распакуйте архив → запустите `START_DEAD_SIGNAL.cmd`.

Требуется установленный **[Node.js 24](https://nodejs.org/en/download)**. Это ZIP-архив игры, не установщик.

</div>

Relay 07 has gone silent. Follow the gravel road through the forest, recover three fuses and get one last transmission out on **87.6 MHz**.

A small first-person horror game for desktop browsers, built with HTML, CSS, vanilla JavaScript and Three.js. The world, low-resolution textures, night sky and sound are generated locally. **HORROR-04 · No Second Chances** adds a choice of difficulty and new puzzle conditions on every run. Five flashes. One life. Audio uses local synthesis, with no microphone access.

## Windows 11 · Запуск

Установите Node.js 24, если его ещё нет. Дважды щёлкните **START_DEAD_SIGNAL.cmd** в папке игры. Откроется [http://127.0.0.1:5173/](http://127.0.0.1:5173/). Оставьте окно запуска открытым. Чтобы остановить запущенный им сервер, нажмите Enter или закройте окно. Если игра уже запущена, лаунчер проверит файлы и откроет тот же адрес. Чужие процессы он не останавливает. Если браузер не открылся, перейдите по адресу из окна запуска.

Для ярлыка на рабочем столе нажмите правой кнопкой на CMD-файл, выберите «Показать дополнительные параметры» → «Отправить» → «Рабочий стол (создать ярлык)». Папка игры должна оставаться на месте.

Выберите режим и нажмите **Начать игру**. Язык меняется внизу справа или в **Настройках**. В обычном режиме доступны подсказки. Перед каждым стартом «Хардкора» включите звук, проверьте, что слышите сигнал, и нажмите **Я готов**. На три высоких звука обернитесь и удерживайте точку на фигуре 0,15 с. Всего на это есть 3 секунды.

## Windows 11 · Quick start

Install Node.js 24 once. Double-click **START_DEAD_SIGNAL.cmd** in the project folder. The launcher waits for the local game files, then opens [http://127.0.0.1:5173/](http://127.0.0.1:5173/) in your default browser. Open the printed URL manually if needed. Leave the window open while playing. Press Enter or close the window to stop its server. A second launch reuses a verified server without taking ownership. An unknown listener on that port produces an error and is left alone.

For a desktop shortcut, right-click the CMD file and choose **Show more options → Send to → Desktop (create shortcut)**. Keep the game folder in place. No admin rights, downloads, package installation or internet connection are needed to play once Node is available.

### Other platforms and development

Run `npm start` in the repository root and open the same URL in a WebGL-capable desktop browser. Use `npm start -- 5174` to select another port. The launcher always uses 5173. The game uses local ES modules and bundled Three.js, so any static HTTP server works.

## Difficulty

Select a mode before starting. The choice is locked during play. Use **Settings** at bottom left or on pause, and **РУ / EN** at bottom right. After death or transmission, restart in the same mode or return to the menu to change it.

| Mode | Frontal attacks | Rear attacks |
| --- | --- | --- |
| Normal (default) | Original windup and charge | Turn and look at the figure within 4.5–4.8 seconds. Directional warnings are optional. |
| Hardcore | Roughly 1–1.5 seconds from the warning to contact on a clear approach. Movement and distance affect contact. | Exactly 3.0 seconds from the cue, including 0.15 seconds continuously aiming the dot at the visible torso or head. No directional captions. |

Every new Hardcore run, including replay, requires the emergency broadcast and an explicit **I'm ready** click. Sound must be enabled. Listen for the test tone. The browser can check its audio context but cannot verify physical speakers, headphones or OS volume. If audio fails, check your output and browser permissions or return to the menu. Losing focus pauses gameplay.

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
- **Three piercing notes** come from behind. Follow the observation rule for your difficulty. These three attacks need no light.
- Quiet distant sightings are not attacks. Use the sounds or enable directional captions in Normal.

Each run generates a new journal timeline, a five- or six-stroke pressure procedure and an electrical routing target from a single random seed. Notes, tapes and subtitles refer to the same seven-minute loop in both languages. Wrong attempts, fullscreen, pause and language changes keep the same answers. Run data lives in memory only.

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
| `src/equipment.js`, `src/generator.js`, `src/puzzles.js` | Interactive machinery, puzzle state and receiver logic |
| `src/reader.js`, `src/listener.js` | Notes and instrument displays, timed encounter |
| `src/difficulty.js`, `src/director.js` | Attack milestones, line of sight, charge budget and responses |
| `src/menu.js`, `src/display.js`, `src/locale.js` | Capture, fullscreen, preferences and RU/EN text including 3D signs |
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

- `npm test` checks difficulty, movement, 2,000 seeds, localization, server readiness, conflicts and shutdown. The Windows-only test runs the actual CMD file from a temporary directory with spaces under `.qa`, with browser launch suppressed. Keep 5173 free or serving this checkout. To check Explorer integration manually, double-click once, verify one browser tab, then press Enter in the owning launcher window. Expect zero failures. GitHub Actions also checks module syntax and runs the journey in Chrome on Ubuntu for pushes to the feature branch and PRs to main.
- Smoke exercises both difficulties, the audio gate, language persistence, fullscreen and refusal, pause/focus loss, sound, both deaths and restart. Journey includes smoke, then plays through both difficulties with deterministic puzzle seeds on the Russian route with keyboard and relative mouse events, checks a live language switch, eight distinct attacks, zero charges, the console, transmission and replay. Expect PASS messages and exit code 0.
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

Firefox needs WebGL support in headless mode. Browser CI runs Chrome only. A separate Windows job exercises the CMD launcher without opening a browser. For Chromium without system Chrome, install the matching browser with `npx --no-install playwright-core install chromium` and set `BROWSER=chromium`.

## History

- **HORROR-01** — Forest approach, Relay 07 and the final transmission.
- **POLISH-01** — Environmental lighting, audio and interaction refinements.
- **HORROR-02** — The Listener, three field puzzles and the radio-room sweep.
- **HORROR-03** — Five flashes, eight encounters, one life, Russian localization and fullscreen.
- **HORROR-04** — Normal and Hardcore, a pre-run broadcast, procedural puzzles, sprint momentum, the new title menu and a Windows launcher.

## License

The original DEAD SIGNAL game code and assets are licensed under the [Apache License, Version 2.0](LICENSE). Copyright © 2026 Suren Ayvazyan; see [NOTICE](NOTICE).

The bundled Three.js library remains under its **separate [MIT License](vendor/LICENSE)**. Changing the project's license does not change third-party licenses. Earlier copies of DEAD SIGNAL distributed under the MIT License retain the rights granted under that version.
