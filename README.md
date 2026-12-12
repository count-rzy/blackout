# DEAD SIGNAL

<div align="center">

<img src="docs/dead-signal.jpg" width="100%" alt="DEAD SIGNAL — retro PSX-style horror game set at an isolated radio station" />

[![PLAY ONLINE](https://img.shields.io/badge/PLAY_ONLINE-NO_INSTALL-c23b36?style=for-the-badge&logo=githubpages&logoColor=white)](https://count-rzy.github.io/blackout/)
[![DOWNLOAD FOR WINDOWS](https://img.shields.io/badge/DOWNLOAD-WINDOWS_ZIP-273b4a?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/count-rzy/blackout/releases/latest/download/DEAD-SIGNAL-Windows.zip)

**[Играть онлайн](https://count-rzy.github.io/blackout/) · [Скачать для Windows](https://github.com/count-rzy/blackout/releases/latest/download/DEAD-SIGNAL-Windows.zip) · [Releases / Версии](https://github.com/count-rzy/blackout/releases)**

*Five flashes. Eight encounters. One life.*

</div>

## The signal is still alive

Relay 07 has gone silent. Walk through a dark forest, recover three fuses, restore the radio station and send one final transmission at **87.6 MHz**. Something is watching. Sometimes what you see is only a phantom. Sometimes it isn't.

**DEAD SIGNAL** is a short first-person PSX-style survival horror game for desktop browsers, built with JavaScript and Three.js. The forest, fog, textures and unsettling sound are generated locally. No microphone access, account or server-side gameplay is required.

### Features

- **Two modes:** Normal preserves the original reactions and optional directional warnings; Hardcore offers faster attacks, no directional hints and a strict **3-second** rear-encounter deadline.
- **Five flashes, no second chances:** defend against five frontal attacks while surviving three encounters from behind. Death restarts the run.
- **Randomized puzzles:** archive codes, pump valves and electrical wiring change with every new game, along with their clues.
- **Immersive audio:** directional warnings, radio interference and distinct footsteps. **Sound is essential for Hardcore.**
- **RU / EN**, native fullscreen (Alt+Enter), a jump and sprint system, and a cinematic ending.

## Play / Играть

**Play online — no downloads, no Node.js:**

https://count-rzy.github.io/blackout/

Use a modern desktop browser with WebGL and sound. Mouse and keyboard are required; mobile support is not currently promised.

**Download on Windows 11 / Скачать для Windows:**

1. [Download the current Windows ZIP](https://github.com/count-rzy/blackout/releases/latest/download/DEAD-SIGNAL-Windows.zip) and extract it fully.
2. Install [Node.js 24](https://nodejs.org/en/download) **once** if it is not already installed.
3. Double-click **`START_DEAD_SIGNAL.cmd`** inside the extracted folder. It opens the game at `http://127.0.0.1:5173/`.
4. Keep the launcher window open while playing. Close it or press Enter to stop the server it started.

**Важно:** для онлайн-версии Node.js **не нужен**. Для скачанной офлайн-версии он требуется один раз; установщик игры и права администратора не нужны. Для удобства можно создать ярлык `START_DEAD_SIGNAL.cmd` на рабочем столе.

## Controls / Управление

| Input | Action |
| --- | --- |
| W A S D | Move / Ходьба |
| Mouse | Look / Обзор |
| Shift | Sprint / Бег |
| Space | Jump / Прыжок |
| RMB / ПКМ | Spend one defensive flash / Вспышка |
| E | Interact / Действие |
| Q | Close a note or leave a control / Назад |
| A / D, W / S | Adjust puzzle and radio controls |
| Esc | Pause / Пауза |
| Alt + Enter | Toggle fullscreen / Полный экран |

**Normal:** two low pulses mean flash toward the threat; three high notes mean look behind you. Directional on-screen hints are optional.

**Hardcore:** no on-screen attack warnings. Rear attacks must be resolved by holding the center dot on the Listener's visible torso or head for 0.15 seconds within **3 seconds**. Each Hardcore run displays a full-screen audio warning before starting.

Read the notes and maintenance plates: all three puzzles have new solutions each run. There are no saves or checkpoints.

## Development

The game runs entirely as local ES modules, with Three.js bundled in `vendor/`. For source setup, tests, GitHub Actions, reproducible headless journeys and architecture, see **[Development & QA](docs/DEVELOPMENT.md)** and **[Changelog](docs/CHANGELOG.md)**.

```sh
npm start
```

Starts the local development server at `http://127.0.0.1:5173/`. Node.js 24 is required for this local command.

## License & credits

Copyright © 2026 **Suren Ayvazyan**. Original game code and assets: **[Apache License 2.0](LICENSE)**; see [NOTICE](NOTICE). Bundled [Three.js](https://threejs.org/) is separately licensed under **[MIT](vendor/LICENSE)**.

[**Latest release**](https://github.com/count-rzy/blackout/releases/latest) · [**Source repository**](https://github.com/count-rzy/blackout)
