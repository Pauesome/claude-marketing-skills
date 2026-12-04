# Layout library

Every layout is a render template that works for any client: `brand.md` supplies
colours, fonts, logo, highlight style and CTA wording; the batch supplies copy and
images. Slot names below are the keys passed to `creative_render`.

**Caps are characters including spaces.** Copy over a cap is rewritten, never
shrunk. `[ ]` marks the highlighted phrase inside `headline` (exactly one).

**Image column:** what the layout needs from Step 3. `none` = free to render.

| ID | Name | Image | Best for |
|---|---|---|---|
| L01 | Person split | 1 person | Any B2C offer; the best-converting static so far |
| L02 | Photo background + overlay | 1 scene | Emotional benefit, lifestyle |
| L03 | Half split: photo / panel | 1 scene | Benefit + one supporting line |
| L04 | Photo card on colour | 1 scene | Simple, calm offer; tool or simulator |
| L05 | Checklist | none | USPs, objection handling |
| L06 | Proof screenshot | real screenshot | Case study, result |
| L07 | Before / after | 2 real screenshots | Result over time, comparison |
| L08 | Photo + checks + UI chip | 1 scene + real UI | Service + proof of the product |
| L09 | Product walkthrough (carousel) | real product screens | How it works, tools, calculators |

Story safe zones apply to every layout: nothing readable in the top 14% or the
bottom 20% of a 1080×1920 canvas.

---

## L01 · Person split
Text column on the left, one person on the right bleeding off the right and bottom
edges, flat brand background. Reference: LeadGenCo P012.

| Slot | Cap | Required |
|---|---|---|
| `eyebrow` | 34 | no |
| `headline` | 60 total, ≤ 22 per line, 2–3 lines | yes |
| `checks` | 3 items × 24 | no (2 on landscape) |
| `subline` | 50 | no (dropped on landscape) |
| `cta` | 18 | yes |
| `person` | image, person on the layout background colour | yes |

- Square / portrait: text column 55% of the width, person on the right 45%, face
  ≥ 30% of the canvas height, eyes in the top third.
- Landscape: same split; max 2 checks, no subline.
- Story: text stacked at the top under the safe zone, person rising from the
  bottom, CTA above the bottom 20%.

## L02 · Photo background + overlay
Full-bleed photo, gradient scrim on the text side, light headline with one
highlighted phrase, logo top-left, CTA, optional brand icon. Reference: LeadGenCo
Alquiler Vitalicio.

| Slot | Cap | Required |
|---|---|---|
| `headline` | 70 total, ≤ 26 per line, 3–4 lines | yes |
| `cta` | 18 | yes |
| `scene` | image, subject on the side opposite the text | yes |
| `icon` | brand icon asset | no |

- Landscape native: text left 50%. Square: text top-left. Story: text in the upper
  half below the safe zone, subject in the lower half.

## L03 · Half split: photo / panel
Photo fills one half, a colour panel the other half with logo, headline, subline,
CTA. Reference: LeadGenCo Product C.

| Slot | Cap | Required |
|---|---|---|
| `headline` | 70 total, ≤ 24 per line, 3–4 lines | yes |
| `subline` | 80 | no |
| `cta` | 18 | yes |
| `scene` | image | yes |
| `icon` | brand icon asset | no |

- Landscape: photo left 50%, panel right. Square: photo top 50%, panel below.
  Story: photo top 45%, panel below.

## L04 · Photo card on colour
Solid brand colour, a text card (logo, headline, CTA) and a photo card side by
side, both rounded. Reference: LeadGenCo Product B (beach).

| Slot | Cap | Required |
|---|---|---|
| `headline` | 60 total, ≤ 26 per line, 2–3 lines | yes |
| `cta` | 18 | yes |
| `scene` | image | yes |
| `icon` | brand icon asset | no |

- Landscape native. Square and story stack the cards: photo on top, text card below.

## L05 · Checklist
Logo, two-line headline with line 2 in a highlight box, subline, 3 checks, small
label, CTA. Text only. Reference: AgencyCo test 1.

| Slot | Cap | Required |
|---|---|---|
| `headline` | 2 lines × 28; line 2 is the highlight | yes |
| `subline` | 70 | no |
| `checks` | 3 items × 44 | yes |
| `label` | 28 (small caps style) | no |
| `cta` | 18 | yes |

- Fill the canvas: the block is vertically centred; no empty band at the bottom.
- Landscape: headline and subline left, checks right.

## L06 · Proof screenshot
Eyebrow, headline, subline, a real screenshot in a frame, label, CTA. Reference:
AgencyCo test 2.

| Slot | Cap | Required |
|---|---|---|
| `eyebrow` | 24 | no |
| `headline` | 2 lines × 30 | yes |
| `subline` | 60 | no |
| `screenshot` | real asset, client names blurred if not cleared | yes |
| `label` | 28 | no |
| `cta` | 18 | yes |

## L07 · Before / after
Centred headline, two real screenshots labelled before and after with an arrow,
subline, label, CTA. Everything centred, including the CTA. Reference: AgencyCo
 test 3.

| Slot | Cap | Required |
|---|---|---|
| `eyebrow` | 24 | no |
| `headline` | 2 lines × 26 | yes |
| `before`, `after` | real assets | yes |
| `before_label`, `after_label` | 10 each | yes |
| `subline` | 60 | no |
| `label` | 28 | no |
| `cta` | 18 | yes |

- Story: screenshots stacked. Landscape: headline left, screenshots right, no subline.

## L08 · Photo + checks + UI chip
Photo background with a dark scrim, headline, subline, 3 checks, CTA, one small
real UI card in a corner. Reference: AgencyCo test 4.

| Slot | Cap | Required |
|---|---|---|
| `headline` | 2 lines × 28 | yes |
| `subline` | 60 | no |
| `checks` | 3 items × 44 | yes |
| `cta` | 18 | yes |
| `scene` | image | yes |
| `chip` | real UI asset | no |

## L09 · Product walkthrough (carousel)
Cover card, one card per product step with the real product screen in a phone or
browser frame and a progress bar, closing card with the result and CTA. Square
only (Meta carousel). Reference: LeadGenCo P013.

| Slot (per card) | Cap | Required |
|---|---|---|
| `step_label` | 10 (e.g. PASO 1) | steps only |
| `title` | 2 lines × 26 | yes |
| `screen` | real product screen asset | steps only |
| `cta` | 24 | cover and closing card |

- 3–5 cards. Figures on screens are examples unless `proof.md` says otherwise, and
  carry "Ejemplo".
