# Style guide

## Principles

1. The original image must stay readable. Do not blur, mosaic or repaint the video.
2. Russian text sits on a semi-transparent dark plate. The Chinese original stays underneath and is faintly visible.
3. One style for the whole game: same font, radius, border and shadow.
4. Dialogue must be readable at a glance during timed decisions.
5. Signs and cards must not look like subtitles. They are placed at the original text location.

## Type styles

### Dialogue

- Plate: black, opacity `0.94`.
- Position: directly below/over the original subtitle box, centered.
- Width: auto, max `92%` of video width.
- Font: Segoe UI Semibold, white, `40 px` at 1080p.
- Line height: `1.18`.
- Max 2 lines. Prefer 1 line. Max ~42 characters per line.
- Padding: `12 px` vertical, `14 px` horizontal at 1080p.
- Radius: `12 px` at 1080p.
- Border: `1 px` white at 12% opacity.
- Shadow: `0 4px 18px rgba(0,0,0,.40)`.

### Vertical signs

- Plate: black, opacity `0.985` (semi-transparent, high contrast).
- Position: exactly over the original vertical sign.
- No blur.
- Text: 2–4 short lines, centered.
- Font: Segoe UI Semibold, white, `20–26 px` at 1080p.
- The plate should cover the whole sign, including characters above and below the main text.
- Vertical signs may use a wider plate than the original column so Russian words fit; keep the plate centered on the sign.
- If the translation is long, shorten it; do not shrink below `20 px`.

Example (`1003F`, 10.42–12.72 s):

```
ЦЕНТРАЛЬНОЕ
БЮРО
НАЧАЛЬНИК
ЧЭНЬ
```

### Background signs

- Same plate style as vertical signs, but sized to the sign.
- Opacity `0.985` for fixed signs; dialogue stays at `0.94`.
- Font `20–26 px` at 1080p.
- Keep the plate inside the safe area; do not cover faces or key action.

### Story cards

- Plate: **paper style** on light paper backgrounds: `rgba(238,228,207,.94)`.
- Text: dark brown/black (`#241a12`), Georgia / Times New Roman, `34–42 px` at 1080p.
- Position: over the original text block.
- Text: centered, 1–3 lines.
- Do not add a second subtitle at the same time if it overlaps the card.
- On dark backgrounds use the dark plate instead.

Paper style matches the game's vintage document cards and hides the Chinese without a black rectangle. The original text remains faintly visible through the semi-transparent plate.

## Priority

1. **Dialogue** — always translated.
2. **Plot-critical signs** — names, organizations, locations, orders, dates.
3. **Story cards** — always translated.
4. **Background/decor text** — translate only if legible and meaningful. Ignore blurry, partially occluded or purely decorative text.

## Safe area

- Keep plates at least `4%` from the frame edges.
- Do not cover faces, hands or important props.
- If a sign is near the subtitle zone, move the sign plate up rather than moving the dialogue.

## Timing

- Cues start on the first frame where the text is readable and end on the last readable frame.
- Add `80–120 ms` of lead-in and `120–160 ms` of tail for readability.
- OCR timing is approximate (±0.2–0.3 s). Final cues must be checked against the video.
