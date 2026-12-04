---
name: square-to-landscape-creative
description: Adapt static ad creatives from square (1:1, 1080×1080) to landscape (1.91:1, 1200×628) for Google Display, Meta link previews, or other wide-aspect placements, while preserving brand fidelity. Use this skill whenever the user wants to resize, adapt, convert, or repurpose a square ad to landscape — even when the request is informal ("make this landscape", "adapt to 1200x628", "I need a horizontal version", "turn this into a Display banner", "wide version please", "convert this square ad"). The skill works by extracting real brand assets (logos, badges, hero clippings) from the source PNG rather than recreating them, then recomposing for the new aspect ratio with supersampled rendering. Use it for any client and any language. Do NOT use this skill for pure cropping with no recomposition, landscape→square, story 9:16 ratios, or when vector source files (SVG/AI/Figma) are available — edit the source directly instead.
---

# Square → Landscape Creative Adaptation

A skill for adapting static ad creatives from 1:1 (square, typically 1080×1080) to 1.91:1 (landscape, typically 1200×628) — the spec for Google Display, Meta link-preview, and most wide-aspect placements — without losing brand fidelity.

## Why this skill exists

When you only have a flattened square PNG and need a landscape version, the wrong instinct is to recreate the ad: rebuild the logos, retype the headline, redraw the badge. That always loses fidelity. Wordmark kerning shifts. ® marks vanish. Photographic textures get cartoonified. Color tones drift. The client sees an ad that is *almost* their brand and rejects it.

The right approach is to treat the source PNG as a parts bin. The logos, the badge, the newspaper clipping, the photo — these are real brand assets sitting inside that PNG. Mask them out with numpy, crop them, and paste them onto a new landscape canvas. Recreate only the things that genuinely have to be redrawn (background shapes, repositioned text, the CTA pill). The result is a landscape composition that holds up next to the original square at any zoom level.

## When this skill triggers

Any of:
- The user uploads a square ad PNG and asks for a landscape version
- The user says "adapt to 1200×628", "make this horizontal", "Display banner version", "wide format", "Meta link image"
- The user references an earlier landscape adaptation and wants to do "the same thing" for more square ads
- The user wants to extend a set of static ads to new ad placements that need landscape

This skill does NOT apply to:
- Landscape → square (different constraints — the badge usually has to shrink or move into the lavender/decorative zone, and headlines need to break differently)
- Square → story 9:16 (a different problem — vertical demands a top headline, mid hero, bottom CTA stack)
- Pure cropping with no recomposition (use bash + ImageMagick or PIL crop)
- Vector source files available (SVG/AI/Figma) — edit the source, don't reverse-engineer from a PNG raster

## Workflow

Follow this sequence. Each step prevents a specific failure mode.

### 1. Inspect the source

Before writing any composition code, look at the file. Open it with `view`, then sample colors and find element bounding boxes with PIL + numpy. You're answering three questions:

- **What's the layout family?** (see Step 2)
- **What's the exact color palette?** Don't guess hex values from memory. Sample them: `Image.open(f).getpixel((20,20))` for a background, `(1050, 540)` for a right-side decorative zone, etc. Real swatches usually differ from the obvious-looking value by a few RGB points and clients notice.
- **Where are the brand assets located?** Use numpy boolean masks to find bounding boxes. Example: a navy logo is `(r<60)&(g<60)&(b<120)`, a lime badge is `(r>200)&(g>235)&(b<185)`, a tan newspaper clipping is `((r-b)>10)&(r>190)&(b<225)`.

Write a short Python inspection block, run it, and print the values. Don't skip this — the rest of the workflow depends on numbers you don't have yet.

### 2. Classify the layout family

Every square ad you'll receive falls into one of two families. Decide which one before composing anything.

**Family A — Flat overlay.** Type and small logos are set directly on the canvas. Headline is editable text, logo is a small lockup, badge sits in a corner. (Example: a square with a navy "LA VANGUARDIA" cintillo at top and headline below.) These adapt to landscape with a **two-column** layout:
- **Left column** (≈ 50–55% of width): eyebrow → small logo → headline → bullets/checks → CTA pill
- **Right column**: large decorative shape (lavender/colored circle bleeding off the right edge) + brand badge

**Family B — Embedded hero.** A photographic or illustrative asset is the focal point — a newspaper clipping, a product shot, a portrait — and the rest of the ad frames it. These adapt to landscape with a **hero-left, badge-right** layout:
- **Left side**: eyebrow above the hero asset, hero asset at ~55% width, CTA (and optional descriptor line) below it
- **Right side**: decorative shape + brand badge

In both families the decorative shape and badge go on the right because in landscape your eye reads left-to-right, the message lives on the left, and the badge serves as the closing signature. Don't flip this without a reason.

### 3. Sample the palette from source pixels

Pull the real RGB values out of the source. Treat these as constants for the whole build:

```python
from PIL import Image
im = Image.open('src.png').convert('RGB')
print('background', im.getpixel((20, 20)))         # top-left corner, usually safe
print('decorative', im.getpixel((1050, 540)))      # right-side decorative zone
print('badge',      im.getpixel((860, 860)))       # inside the brand badge
print('purple/dark text', im.getpixel((200, 400))) # inside a heavy headline glyph
```

If the source has a textured asset (paper, fabric, gradient), also sample a clean interior patch — you'll need it later for retouching (Step 6).

### 4. Extract brand assets via masks

For each brand asset, build a boolean mask, find its bounding box, and crop. Two patterns cover most cases:

**Pattern A — Solid-color element (navy banner, dark logo block):**
```python
import numpy as np
a = np.array(im)
mask = (a[:,:,0]<60) & (a[:,:,1]<60) & (a[:,:,2]<120)
mask[330:, :] = False        # restrict search to upper area
mask[:150, :] = False
ys, xs = np.where(mask)
x0, y0, x1, y1 = xs.min()-3, ys.min()-3, xs.max()+4, ys.max()+4
im.crop((x0, y0, x1, y1)).save('logo.png')
```

Why restrict the search region: a "dark navy" mask will also catch headline text, CTA buttons, and other dark elements. Constrain to the y-band you know contains the target.

**Pattern B — Circular badge (round, colored, possibly cut off at canvas edge):**
```python
from PIL import ImageDraw
lime = (a[:,:,0]>200) & (a[:,:,1]>235) & (a[:,:,2]<185)
ys, xs = np.where(lime)
cx = (xs.min() + xs.max()) // 2
cy = (ys.min() + ys.max()) // 2
r  = max(xs.max()-xs.min(), ys.max()-ys.min()) // 2

# Pick a source square that fully contains the disc — find a frame
# where the full circle is visible (sometimes you have multiple sources,
# some with the badge cropped at the edge, some with it fully visible).
content = im.crop((cx-r, cy-r, cx+r, cy+r)).convert('RGB')

D = 2*r
badge = Image.new('RGBA', (D, D), (0, 0, 0, 0))
m = Image.new('L', (D, D), 0)
ImageDraw.Draw(m).ellipse((2, 2, D-3, D-3), fill=255)  # erode 2px to kill halo
badge.paste(content, (0, 0))
badge.putalpha(m)
badge.save('badge.png')
```

The 2-pixel erosion on the alpha mask matters — it eliminates the cream/white halo that would otherwise appear when the badge sits on a new background color.

**Pattern C — Embedded hero asset (newspaper clipping, photo with rough edges):**

For Family B, crop the hero as a single rectangle. Constrain the search to the hero's y-band (e.g., y ∈ [215, 805]) so eyebrow text and badge don't pollute the bounding box. Mask out the badge region with a circular keep-out before computing the bbox:

```python
yy, xx = np.mgrid[0:H, 0:W]
paper[(xx-bcx)**2 + (yy-bcy)**2 < (br+30)**2] = False  # exclude badge
paper[:215, :] = False; paper[805:, :] = False        # exclude eyebrow + footer
```

### 5. Build the landscape composition

Render at **2× supersampling** and downscale to 1200×628 with LANCZOS. This eliminates pixel-level edge artifacts on text and shape boundaries, especially important for serif headlines and the rounded CTA pill.

```python
S = 2
W, H = 1200*S, 628*S
img = Image.new('RGB', (W, H), CREAM)
# ... compose at 2x ...
img.resize((1200, 628), Image.LANCZOS).save(out_path)
```

The script `scripts/build_template.py` has a ready-to-adapt boilerplate covering both families, font helpers, CTA pill, tracked-text eyebrow, and bullets-with-check-circles. Copy it, replace the color constants with the values you sampled in Step 3, replace the asset filenames, and edit the headline/bullets/CTA. Don't try to write this from scratch every time — the boilerplate handles the supersampling, font loading, and pixel-perfect positioning that are easy to get subtly wrong.

### 6. Handle the badge-overlap problem (Family B only)

In the original square, the brand badge often sits *over* the hero asset, covering one corner. When you crop the hero into its own rectangle, you inherit that overlap — a chunk of badge color (and sometimes a few badge letters) bleeds into the corner of the cropped hero.

Two ways to handle this. Pick one and tell the user:

- **Option A — Re-overlap (zero retouching, recommended).** Place the badge in the landscape composition so it covers the same corner of the hero asset it covered in the original. The hero looks unmodified because the badge is still hiding the imperfect corner.
- **Option B — Scrub and texture-fill.** Identify the badge-color pixels in the cropped hero and replace them with a sampled texture tile from a clean blank zone of the asset. Use this only when the hero needs to be visually separated from the badge in the landscape layout. The trap: if you sample the texture tile from a region with text or rules, the fill will splat text fragments into the corner. Sample from the largest empty interior patch of the asset (the area below the last bullet line, in the case of a clipping). Code pattern in `scripts/build_template.py`.

Never replace badge-overlap pixels with a flat color — flat fills look like Photoshop scars on textured assets.

### 7. Verify before delivering

Always `view` the final PNG before presenting it. Check for:
- Lavender/decorative bleed into the cropped hero
- Lime/colored residue from a badge that overlapped a cropped asset
- Headline text running into the right-side decorative shape (reduce font size or rewrap)
- Eyebrow text or descriptor line getting clipped by the badge
- Halo around the badge (sign that the alpha erosion wasn't enough)
- Pixel-fuzzy edges (sign that you forgot the 2× supersample)

Then present with `present_files`, summarize what you did to preserve fidelity, and offer the next set of ratios (Stories 1080×1920, 4:5 1080×1350) explicitly — clients almost always need them right after.

## Font handling

Brand fonts are rarely available in the environment. The pragmatic defaults that read closest across most Spanish/English creatives:

- **Serif headlines** → `Lora-Variable.ttf` (set variation to `SemiBold` or `Medium`), at `/usr/share/fonts/truetype/google-fonts/Lora-Variable.ttf`
- **Sans-serif eyebrow + CTA** → `LiberationSans-Bold.ttf`, at `/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf`

These substitutes are close enough that the result reads as on-brand at glance, but you must **disclose the substitution to the user**. Say something like: "I used Lora and Liberation Sans as close substitutes for the brand fonts. If you give me the real brand fonts, I'll recompose to cuadrar al pixel." Don't pretend you matched the brand fonts — clients with type-aware designers will spot it.

If the user mentions the real brand fonts later, accept TTF/OTF uploads to `/mnt/user-data/uploads/`, copy them to the working directory, and recompose.

## Common pitfalls

**1. Hardcoded colors that drift.** "I know that cream, it's #F7F5E9." Maybe. But sample it anyway — a 2-point drift on the background turns into a visible seam against the original square in a side-by-side review.

**2. Bounding boxes that grab unintended elements.** A "dark text" mask catches the eyebrow row, the CTA pill, the headline, the bullet text. Always restrict to the y-band you know contains the target.

**3. Headlines that don't fit at the target size.** Landscape has only ~600px of headline width vs. the square's ~900px. Use the `fit_lines` helper in the template — it auto-decrements the font size until all lines fit the max width.

**4. The badge halo.** Without alpha erosion the disc sits inside a faint 1–2px ring of source-background color. Always erode the alpha mask by 2–3 pixels.

**5. Flat-color retouching on textured assets.** A 3-pixel solid patch on a textured newspaper clipping is more visible than the original badge overlap. Use texture tiles.

**6. Forgetting to view the output.** Bugs that look obvious in the rendered image (lavender bleed, text overlap, halo) are invisible in the code. Always `view` before `present_files`.

**7. Rebuilding fonts every loop iteration.** When generating 5+ creatives in one pass, build font objects once outside the loop, not inside.

## The template script

`scripts/build_template.py` is a working boilerplate that covers both layout families. Adapting it for a new client is:

1. Replace the `CREAM/PURPLE/ACCENT/HIGHLIGHT/CTA_TEXT/CTA_BG` color constants with sampled RGB tuples from Step 3
2. Update the asset filenames at the top (`LOGO_PATH`, `BADGE_PATH`, `HERO_PATH` for Family B)
3. Pick `build_flat()` (Family A) or `build_hero()` (Family B) and edit the headline lines, bullets, CTA copy, and optional descriptor line
4. Run it. View the output. Iterate if needed.

The script never references a specific client's brand identity — colors and assets are parameters. Don't hardcode brand specifics into it; keep them in the call site.

## Quick reference: target spec

- **Final size**: 1200×628 px (1.91:1, Google Display + Meta link preview)
- **Render size**: 2400×1256 px (2× supersample), downscaled with LANCZOS
- **File format**: PNG, RGB
- **Safe text margin**: ≥56 px from any edge (matters more on Meta where attribution overlays appear)
- **Headline width budget**: ~600 px in Family A layouts, ~580 px in Family B
- **Badge diameter**: ~310 px (about 50% of canvas height)
