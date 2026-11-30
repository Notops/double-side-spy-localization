# Double Side Spy localization

[Русская версия 0.4.2](https://github.com/Notops/double-side-spy-localization/releases/tag/v0.4.2-ru) · [English edition 0.4.2](https://github.com/Notops/double-side-spy-localization/releases/tag/v0.4.2-en) (machine translated)

Russian localization for **Spy Alliance / 谍影成双**: interface, burned-in dialogue, vertical signs and story cards.

> **Status: release 0.4.2.** Cue files are included for all **176 videos**. 23 videos contain no burned-in text and use empty cue arrays. The pack contains **769 subtitle cues**. Chapter 1 (`1000T`–`1002M`) and the pilot videos remain hand-curated; the rest were assembled from the precomputed OCR/translation pass.

## What is inside

- `mod/ru.js` — interface translation.
- `mod/ru-subs.js` — runtime video overlay.
- `mod/subs/*.json` — per-video timing and translation data (176 files).
- `installer/install.bat` — installer.
- `installer/uninstall.bat` — clean uninstall.
- `docs/` — style guide, data format, and pipeline.
- `data/glossary.json` — character and term glossary.
- `data/translations.json` — source-text → Russian translation memory used to build the cue files.

## Important

- **No OCR at runtime.** All recognition and translation is precomputed. The game only looks up the current cue by video time, so there is no full-screen scanning and no OCR lag during decision timers.
- **No video re-encoding.** The mod uses an Electron DOM overlay on top of the original video.
- The original Chinese text is **not blurred**. Dialogue uses a dark plate at `0.94` opacity; signs and cards use a dark/paper plate at `0.985`. The Chinese may remain faintly visible underneath, but the Russian is the readable layer.
- The mod is client-side. It does not change game logic or multiplayer data.

## Install

1. Close the game.
2. Run `installer/install.bat`.
3. If the installer cannot find the game, enter the folder that contains `SpyAlliance.exe`.
4. Launch the game.

The installer backs up existing `ru.js` / `ru-subs.js` files and patches `resources/app/src/player.loader.js` with a marked block. Steam updates may overwrite the loader; run the installer again after a game update.

## Uninstall

1. Close the game.
2. Run `installer/uninstall.bat`.
3. The installer removes the loader block and restores the previous mod files if a backup exists.

## Toggle subtitles

Press **Ctrl+Alt+R** in game to toggle the video overlay on/off. The choice is saved in `localStorage`.

You can also use the developer console:

```js
localStorage.setItem('ruSubs', 'off')  // disable
localStorage.setItem('ruSubs', 'on')   // enable
```

The hotkey works without restarting the game.

## Requirements

- Windows 10/11.
- The Steam version of Spy Alliance.
- The game folder must be writable (no administrator rights are normally required).

## Known limitations

- 23 videos have no burned-in text; their cue files are intentionally empty.
- Minor shop signs may be skipped when OCR produced fragments rather than meaningful text.
- Subtitle coverage depends on the source OCR.

## Roadmap

- [x] Runtime overlay prototype.
- [x] Dialogue cues for Chapter 1.
- [x] Vertical-sign plate style without blur.
- [x] Full-frame OCR for all 176 videos.
- [x] First full translation pass for all videos.
- [x] Cue files for all 176 videos.
- [x] Release package, versioning and checksums.

## Credits

Translation and mod: community localization project. Game assets remain the property of their respective owners.

## Build

Run `python tools/build_release.py dist` to build both packages.
