# DEAD SIGNAL 

<div align="center">

<img src="docs/dead-signal.jpg" width="100%" alt="DEAD SIGNAL — психологический хоррор в стиле PSX о заброшенной радиостанции" />

[![PLAY ONLINE](https://img.shields.io/badge/PLAY_ONLINE-NO_INSTALL-c23b36?style=for-the-badge&logo=githubpages&logoColor=white)](https://count-rzy.github.io/blackout/)
[![DOWNLOAD FOR WINDOWS](https://img.shields.io/badge/DOWNLOAD-WINDOWS_ZIP-273b4a?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/count-rzy/blackout/releases/latest/download/DEAD-SIGNAL-Windows.zip)

**[Играть онлайн](https://count-rzy.github.io/blackout/) · [Скачать для Windows](https://github.com/count-rzy/blackout/releases/latest/download/DEAD-SIGNAL-Windows.zip) · [Все релизы](https://github.com/count-rzy/blackout/releases)**

*Пять вспышек. Восемь встреч. Одна жизнь.*

**[Русский](#русский) · [English](#english)**

</div>

---

## Русский

### Сигнал всё ещё жив

Радиостанция **Relay 07** замолчала. Впереди — ночной лес, туман, заброшенные здания и последняя попытка отправить сообщение на частоте **87,6 МГц**. Чтобы запустить передатчик, придётся восстановить питание. Но чем ближе ты к разгадке, тем отчётливее становится ощущение, что **в лесу кто-то есть**.

**DEAD SIGNAL** — короткий психологический survival horror от первого лица в эстетике PlayStation 1 (PSX). Исследуй местность, решай головоломки, прислушивайся к звукам и постарайся пережить встречу со Слушателем (*The Listener*).

Игра создана на **JavaScript и Three.js**. Лес, туман, текстуры и звуковые эффекты формируются локально. Для игры не нужны регистрация, микрофон или подключение к игровому серверу.

### Особенности

- **Атмосфера старого хоррора:** низкополигональная графика, мрачный лес, радиопомехи и тревожные звуки.
- **Пять защитных вспышек:** фонарик позволяет отразить пять атак спереди. Потратишь заряд впустую — обратно его не получишь.
- **Восемь опасных встреч:** пять атак спереди и три появления за спиной. Звуки предупреждают об угрозе; не каждое появление силуэта означает нападение.
- **Три головоломки:** архив, насосная станция и электрический щит. Ответы и подсказки меняются при каждом новом прохождении.
- **Два уровня сложности:** обычный и хардкорный.
- **Русский и английский языки**, полноэкранный режим, бег, прыжки и сюжетная концовка.

### Как запустить

**Вариант 1 — играть онлайн (проще всего).**

**[▶ Запустить DEAD SIGNAL в браузере](https://count-rzy.github.io/blackout/)**

Ничего скачивать и устанавливать не нужно. Открой ссылку в современном браузере на компьютере. Требуются **мышь, клавиатура и поддержка WebGL**. Полноценная поддержка смартфонов пока не заявлена.

**Вариант 2 — скачать для Windows 11.**

1. **[Скачай ZIP-архив последней версии](https://github.com/count-rzy/blackout/releases/latest/download/DEAD-SIGNAL-Windows.zip).**
2. Распакуй архив целиком в удобную папку.
3. Если Node.js ещё не установлен, один раз установи **[Node.js 24](https://nodejs.org/en/download)**.
4. Запусти **`START_DEAD_SIGNAL.cmd`** двойным щелчком.
5. Игра откроется по адресу **http://127.0.0.1:5173/**. Не закрывай окно запуска, пока играешь.

Для остановки локального сервера нажми **Enter** в окне запуска или закрой это окно. Можно создать ярлык CMD-файла на рабочем столе, но папку с игрой после этого лучше не перемещать.

**Важно:** Node.js нужен только для локального запуска скачанной версии. **Для игры онлайн он не требуется.** Установщик игры и права администратора не нужны.

### Управление

| Клавиша | Действие |
| --- | --- |
| **W / A / S / D** | Передвижение |
| **Мышь** | Осмотр |
| **Shift** | Бег |
| **Space** | Прыжок |
| **Правая кнопка мыши** | Одна защитная вспышка фонарика |
| **E** | Взаимодействовать / подтвердить |
| **Q** | Закрыть запись или выйти из настройки |
| **A / D, W / S** | Управлять цифрами, переключателями и настройкой радиоприёмника, когда открыта соответствующая панель |
| **Esc** | Пауза / освобождение указателя |
| **Alt + Enter** | Полноэкранный режим |

Фонарик не нужно держать зажатым: **каждое отдельное нажатие ПКМ тратит один заряд**. Всего зарядов пять, и они не восстанавливаются. Переключить язык, звук и параметры отображения можно в меню настроек.

### Сложность и выживание

| | **Обычный** | **Хардкор** |
| --- | --- | --- |
| Атаки спереди | Больше времени на реакцию | Примерно 1–1,5 секунды до столкновения при прямом сближении |
| Атаки сзади | Около 4,5–4,8 секунды, чтобы обернуться и увидеть существо | Всего 3 секунды, включая 0,15 секунды удержания точки прицела на фигуре |
| Подсказки | Можно включить указатели направления | Направленных экранных подсказок нет |

**Два низких сигнала** предупреждают об атаке спереди: найди Слушателя и направь на него вспышку. **Три пронзительных сигнала** означают угрозу за спиной: быстро обернись и посмотри на существо. На эти встречи заряд тратить не нужно.

Иногда вдалеке появляются лишь силуэты-призраки — не расходуй вспышки на каждый подозрительный звук или движение. В хардкоре **звук обязателен**: перед стартом игра предложит проверить его и подтвердить готовность.

**Одна жизнь:** после гибели забег начинается заново. Сохранений и контрольных точек нет. Зато головоломки меняются между попытками, поэтому записи и технические таблички действительно стоит читать.

### Разработка и исходный код

Исходники открыты. Для локального запуска из репозитория потребуется Node.js 24:

```sh
npm start
```

После запуска открой **http://127.0.0.1:5173/**. Игра использует локальные ES-модули, а Three.js уже находится в `vendor/`.

Подробности об устройстве проекта, автоматических тестах и проверках браузеров — в **[Development & QA](docs/DEVELOPMENT.md)**. История обновлений — в **[Changelog](docs/CHANGELOG.md)**.

### Автор и лицензия

**Suren Ayvazyan (© 2026).** Исходный код игры и оригинальные материалы распространяются по **[Apache License 2.0](LICENSE)**; дополнительные сведения — в [NOTICE](NOTICE). Встроенная библиотека **[Three.js](https://threejs.org/)** распространяется отдельно по лицензии **[MIT](vendor/LICENSE)**.

---

## English

### The signal is still alive

**Relay 07** has gone silent. Follow a gravel road through a foggy forest, restore the station's power, and transmit one final message on **87.6 MHz**. Something is watching you. Some silhouettes are only phantoms. Others are not.

**DEAD SIGNAL** is a short, first-person PSX-style psychological survival horror game built with **JavaScript and Three.js**. It runs in desktop browsers with no account, microphone, or game server required.

### Features

- Atmospheric low-poly forest, abandoned radio station, procedural visuals, and unsettling synthesized audio.
- **Five defensive flashes, eight encounters, one life:** five threats from the front and three from behind.
- **Three randomized puzzles** with clues that change on every new run.
- **Normal and Hardcore** difficulty modes, Russian and English localization, fullscreen, sprinting, jumping, and a cinematic finale.

### Play

**[▶ Play online — no installation](https://count-rzy.github.io/blackout/)**

Use a modern **desktop** browser with WebGL, keyboard, and mouse. Mobile support is not guaranteed.

**[Download for Windows](https://github.com/count-rzy/blackout/releases/latest/download/DEAD-SIGNAL-Windows.zip):** extract the ZIP, install [Node.js 24](https://nodejs.org/en/download) if needed, and double-click `START_DEAD_SIGNAL.cmd`. The game opens at **http://127.0.0.1:5173/**. Keep the launcher window open during play. Node.js is **not required** for the online version.

### Controls

| Input | Action |
| --- | --- |
| **W / A / S / D** | Move |
| **Mouse** | Look around |
| **Shift** | Sprint |
| **Space** | Jump |
| **Right mouse button** | Spend one defensive flash |
| **E** | Interact / confirm |
| **Q** | Close a note or leave a control |
| **A / D, W / S** | Adjust active puzzle and receiver controls |
| **Esc** | Pause / release pointer |
| **Alt + Enter** | Toggle fullscreen |

**Two low pulses** signal a frontal attack: face the Listener and use a flash. **Three piercing notes** signal a threat behind you: turn and look at the figure. Rear encounters do not consume flashes. Distant sightings may be harmless phantoms.

Normal mode gives you more reaction time and optional directional hints. Hardcore removes those hints, makes frontal attacks faster, and gives you **three seconds** to turn and hold your aim on a rear threat for **0.15 seconds**. Sound is essential in Hardcore. Death restarts the entire run; there are no saves or checkpoints.

### Development

To run the source locally with Node.js 24:

```sh
npm start
```

See **[Development & QA](docs/DEVELOPMENT.md)** for architecture, testing, and browser automation, or **[Changelog](docs/CHANGELOG.md)** for release history.

### License and credits

Copyright © 2026 **Suren Ayvazyan**. Original game code and assets are released under the **[Apache License 2.0](LICENSE)**; see [NOTICE](NOTICE). Bundled **[Three.js](https://threejs.org/)** retains its separate **[MIT license](vendor/LICENSE)**.

[**Latest release**](https://github.com/count-rzy/blackout/releases/latest) · [**Source repository**](https://github.com/count-rzy/blackout)
