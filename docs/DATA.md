# Cue data format

One file per video: `mod/subs/<video>.json`.

```json
{
  "video": "1003F",
  "source": "1003F.mp4",
  "fps": 25,
  "cues": [
    {
      "id": "1003F:0001",
      "type": "dialogue",
      "start": 12.34,
      "end": 15.67,
      "box": [0.32, 0.86, 0.36, 0.08],
      "zh": "原始中文字幕",
      "ru": "Русский текст",
      "style": "dark",
      "opacity": 0.8,
      "fontSize": 40,
      "priority": 1
    }
  ]
}
```

## Fields

| Field | Type | Required | Meaning |
|---|---|---|---|
| `id` | string | yes | Stable cue id. |
| `type` | `dialogue` / `sign` / `card` / `banner` | yes | Rendering style. |
| `start` | seconds | yes | Cue start. |
| `end` | seconds | yes | Cue end. |
| `box` | `[x, y, w, h]` | yes | Normalized to the video frame (0–1). For dialogue: original subtitle box. For signs/cards: plate box. |
| `zh` | string | no | OCR source text, kept for QA. |
| `ru` | string or string[] | yes | Russian text. Array = explicit line breaks. |
| `style` | `dark` / `paper` | no | Plate palette. `dark` for dialogue/signs, `paper` for story cards on light paper backgrounds. |
| `opacity` | number | no | Plate opacity. Default: `0.94` dialogue, `0.985` card/sign. |
| `fontSize` | px at 1080p | no | Override. |
| `priority` | 1 / 2 / 3 | no | 1 = plot-critical, 2 = context, 3 = decor. |
| `note` | string | no | Translator note. |

## Rules

- Cues must be sorted by `start`.
- `start < end`.
- No duplicate `id`.
- `ru` must not be empty.
- For signs, `box` is the **plate** area, not necessarily the exact original text box. It must cover the whole sign.
- For dialogue, the renderer auto-sizes the plate around `ru` and anchors it to the bottom of `box`.
- For `card`, the renderer uses the box as a fixed plate and centers the text.
- Keep `zh` for future re-translation and QA.

## Empty videos

All 176 videos have a cue file. If a video has no burned-in text, the file still exists with an empty `cues` array. This lets the overlay treat every video uniformly.

## Adding a video

1. Put the translated JSON into `mod/subs/`.
2. Validate it: `node tools/validate_subs.mjs`.
3. Run the game, open report/debug mode and check the scene. Use the debug toolbar to rewind 5 seconds or jump to adjacent videos.
