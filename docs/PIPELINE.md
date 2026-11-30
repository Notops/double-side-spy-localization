# Localization pipeline

## Goal

Translate all 176 unique videos to professional quality, with precomputed cues and a runtime overlay that never performs OCR.

## Stages

### 1. Inventory and context

- Extract the video list from `config.resource.video`.
- Group scenes by chapter, location and characters.
- Record duplicates and special cases (`1104T`, `1044T2`).
- For each video, collect title, duration, resolution, fps and scene context.

### 2. OCR

Two passes:

1. **Full-frame pass** — 2 fps at 1280 px. Captures dialogue, signs, banners and story cards in one pass. This is the primary pass; it is fast enough to run over all 176 videos.
2. **Dialogue pass** — optional fallback for short lines: bottom ~20% of the frame, 4 fps, if the full-frame pass misses a cue.

For every detected box:

- OCR confidence.
- Normalized coordinates.
- Frame timestamp.
- Text hash.

### 3. Cue segmentation

- Group identical/near-identical OCR results across frames.
- Merge boxes that move slightly (camera movement).
- Split when the text changes.
- Drop boxes shorter than ~0.4 s.
- Add lead-in/tail.

### 4. Classification

- `dialogue` — bottom zone, consistent width, changes with speech.
- `sign` — vertical or static, outside the subtitle zone, often short.
- `card` — large text block, centered, often at scene transitions.
- `banner` — wide horizontal text, e.g. location/date.
- `decor` — small, blurry, background text. Translate only if meaningful.

### 5. Glossary and character bible

Build one glossary for the whole game:

- Character names and ranks.
- Organizations and abbreviations.
- Locations.
- Period-specific terms.
- Recurring UI terms.

Use `data/glossary.json`. Every translator and every batch must use it.

### 6. Translation

Professional approach, not line-by-line machine translation:

- Translate in batches of 20–50 cues with scene context.
- Keep character voice and register.
- Prefer natural Russian over literal Chinese syntax.
- Keep lines short enough for timed reading.
- Do not translate profanity or slang literally if it sounds unnatural.
- Mark uncertain lines for review.

### 7. Review and QA

- Native-language proofread.
- Timing check against the video.
- Line-length / CPS check.
- Overlap check: dialogue, sign and card must not cover each other.
- In-game check on a sample of scenes from every chapter.

### 8. Build and validate

- Generate `mod/subs/<video>.json`.
- Run `node tools/validate_subs.mjs`.
- Check that every video in the game has a data file.
- Check that every cue has a non-empty `ru`.

### 9. Runtime

- `ru-subs.js` loads the JSON for the current scene.
- Every 50 ms it checks `currentTime` and updates the DOM only when the active cue set changes.
- No OCR, no frame capture, no video re-encoding.

### 10. Package

- `mod/` — runtime files and data.
- `installer/` — install/uninstall scripts.
- `README.md`, `docs/`, `VERSION`.
- Zip the folder, publish checksums.

## Quality gates

- [ ] OCR recall checked on a 10-video sample.
- [ ] Glossary approved.
- [ ] Translation sample approved by the user.
- [ ] All cues validated.
- [ ] In-game QA on 10 scenes.
- [ ] Install/uninstall tested on a clean copy.
- [ ] Package versioned and checksummed.

## Current status

- Runtime overlay: working, data-driven, multi-cue, 50 ms updates, no runtime OCR.
- Test data: `1003F`, `1003M`, `1082T`.
- Sign style: no blur, semi-transparent plate.
- Story cards: paper-style plate, tested in game.
- Full OCR: done for all 176 videos (1292 raw candidates).
- Pilot: 7 videos, 120 cues, tested in game.
- Batch manifest: 869 cleaned cues, 765 unique texts, 20 translation batches.
- Full translation: in progress.
- Installer / uninstaller: working.
- Subtitle toggle: `Ctrl+Alt+R`.
