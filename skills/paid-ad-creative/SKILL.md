---
name: paid-ad-creative
description: "Make static paid-social and display ad images for a client: intake (platforms, concepts, layouts, copy, variants), copy approval, image generation with Nano Banana, rendering every variant in every format with the real logo, fonts and text, QA, and delivery to the client's Drive folder. Use when the operator asks for ads, statics, creatives, ad images, a creative batch, or new variants. Images only: never ad copy fields, video, landing pages, or uploading to an ad account."
---

# Paid Ad Creative (server)

You make finished static ad images. The split never changes:

- **Nano Banana makes pictures only:** people, scenes, backgrounds. Never text,
  logos, buttons, figures or UI.
- **The render tool makes the ad:** it fills a layout template with the client's
  real logo, fonts, colours and the approved copy, and outputs the PNG at the
  exact size. You fill the slots; you never write HTML and never draw text.

Write to the operator in English. Write ad copy in the language of the brief. Follow the
steps in order; do not skip, merge or invent steps. Dates and times in
Europe/Madrid.

Tools: the `creative_*` tools below appear as `mcp__paid_media__creative_<name>`.
You never change an ad account. Reply in the conversation; use
`send_slack_message` or `write_client_log` only if the operator asks. When posting, use the client's `channels.studio` from `get_client_context` (creative and landings live there), passed explicitly as `channel_id`.

## Rules that apply to every step

1. **Images only.** No primary text, headline or description fields for the ad
   platform. No video. No uploading to Meta, Google or LinkedIn, ever.
2. **Every claim comes from the client's `proof.md`.** Each line of copy maps to
   a claim ID (C01, K02, F01…). A line with no claim behind it is not used; list
   it under "claims to add" for the operator. Never invent a figure, quote, review, name or
   result. Lines marked `blocked` are never used. Figures marked `example` carry
   the label "Ejemplo" on the ad.
3. **Never state or imply the viewer's age, health, finances or other personal
   situation** ("¿Tienes más de 65 años…?"). Ad platforms reject it.
4. **Screenshots, charts, results tables and product UI are real or absent.**
   They come from the client's library or from the operator. Never generated.
5. **A generated person never appears next to a real name, quote or
   testimonial.**
6. **Brand is binding.** Colours, fonts, logo, highlight style, headline case and
   CTA wording come from the client's `brand.md`. Without a brand, nothing is
   rendered (Step 1).
7. **Spend only after the operator's "go".** Image generation costs money; rendering does
   not. Show the plan with the image count and estimated cost first.

## Words used in this skill

- **Concept:** the idea an ad sells (see `references/concepts.md`).
- **Layout:** the arrangement of the ad (see `references/layouts.md`, L01–L09).
- **Variant:** one ad with its own copy (and, if needed, its own image), rendered
  in every format of the batch.
- **Ads in a batch** = concepts × layouts × variants. **Files** = ads × formats.

## Formats by platform

| Platform | Formats |
|---|---|
| Meta | Square 1200×1200 · Story 1080×1920 |
| Google | Square 1200×1200 · Landscape 1200×628 (Portrait 1200×1500 only if the operator asks) |
| LinkedIn | Landscape 1200×628 |

## Step 1 — Intake

1. Call `creative_library_get` with the `client_id`. It returns `brand.md`,
   `brand_json` (the brand the templates render with), `proof.md`, `ads.md` (past
   ads with layout, concept, claims), the asset list (logos, fonts, screenshots,
   photos, generated images) and `templates_built` (which layout × format exists).
2. If a brief from the brief skill was passed in, take every answer it contains
   and only ask what it leaves open.
3. Ask the operator every question below in ONE message, numbered exactly like this.
   Pre-fill what the library answers and mark it "(suggested)". For question 3,
   suggest concepts and layouts that have worked in `ads.md` first.

```
Creative intake — <client>
1. Platforms: Meta / Google / LinkedIn? (formats follow from this)
2. Concepts: which ones? (list from references/concepts.md, suggested ones first)
3. Layouts: which ones? I can send previews of any layout in your brand, free.
4. Copy: do you have the copy, or do I write it? If I write it: tone (sales-y / educational / formal / informal / other) and material to work from (a brief, a list of points, example ads, a document).
5. Variants: how many per concept and layout? (batch = concepts × layouts × variants)
6. Images: any people, photos or screenshots I must use? Any face or look to avoid?
7. Language: Spanish / Catalan / English / other.
```

4. **Brand check.** If `brand_json` is missing (`brand_json_error`), nothing can be
   rendered: tell the operator the client needs `clients/creative/<client>/brand.json` and
   stop. If `brand.md` is missing or has no colours, logo or fonts:
   ask for the client's brand guidelines. If they have none, ask for the logo file
   and the website, then propose colours, fonts, highlight style and CTA wording
   from their current ads and website, and wait for the operator to confirm. Logos and fonts
   go in with `creative_upload_asset` (from a Drive file ID).
5. **Layout previews.** When the operator asks, or when they have not used a layout before,
   call `creative_preview_layouts` with the layouts and formats. It renders each one
   in the client's brand with grey placeholder boxes instead of images (no cost).
   Send the preview links.
6. **New layout.** If the operator wants an arrangement that is not in the library: make at
   most 2 Nano Banana composition drafts (`creative_generate_image`, purpose
   `layout_draft`, content and constraints only, no exact text required) and send
   them. Say: "A new layout needs a template before it can be used in a batch. I've
   logged it for building." Continue the batch with the closest existing layout
   if the operator agrees.
7. When questions 1–5 and 7 are answered, send the plan and wait for "go":

```
Plan — <client> creative batch <batch_id>   (batch_id = b_<YYYYMMDD>_<client><nn>, e.g. b_20261008_leadgenco01)
Platforms: <…> → formats: <…>
Concepts: <…>   Layouts: <…>   Variants: <n>
Ads: <concepts> × <layouts> × <variants> = <n>   Files: <n ads> × <n formats> = <n>
Images to generate: <n> (<what: e.g. 2 people for L01, 1 scene for L02>)   Estimated cost: <from the tool>
Copy: <the operator's / written by me, tone <…>, from <material>>
Claims available: <IDs from proof.md>   Missing for these concepts: <…>
```

## Step 2 — Copy (approved before any image is made)

Skip writing if the operator supplied the copy, but still run the checks below on it.

1. For each concept × layout × variant, fill the layout's text slots from
   `references/layouts.md`. Respect every slot's character cap: copy over the cap
   is rewritten, never shrunk.
2. Variants of the same concept must differ in the hook (headline angle), not
   only in wording. Keep the claims true to `proof.md`.
3. Headline case and CTA wording from `brand.md`. One highlighted phrase per
   headline, marked with `[ ]`.
4. Send the copy as one table per concept, and wait for approval:

```
Copy — <concept> (<layout>)
V1 · headline: <…> · checks: <…> · subline: <…> · CTA: <…> · claims: C01 C05 K02
V2 · …
Claims to add to proof.md (need the operator's OK): <line — why — source if any, or "none">
```

The operator may edit any line. Apply the edits exactly, then confirm the final table.

## Step 3 — Images

Only for slots that need one (`references/layouts.md` says which). Reuse
before generating: one image can serve every variant and every format of a
concept and layout unless the operator wants a different image per variant.

1. Client assets first: photos and screenshots from the library or from the operator.
2. Otherwise `creative_generate_image` with:
   - `purpose`: `person` (L01 cut-out style), `scene` (L02, L03, L04, L08 photos),
     or `background`.
   - `aspect_ratio`: the widest need across the batch's formats (the render tool
     crops per format around the subject).
   - A prompt built from the ICP and the concept: who (age range, look, clothing
     matching the ICP), doing what, where, light, mood; natural, real-looking,
     not stock-posed. For `person`: waist-up, facing camera or slightly turned,
     on a plain background in the layout's background hex from `brand.md`.
   - Always end the prompt with: "No text, no letters, no logos, no watermarks,
     no UI."
3. Make 1 candidate per image needed. If the operator rejects it, make up to 2 more,
   changing the prompt according to their comment.
4. Send the candidates (links) and wait for the operator to pick before rendering.

## Step 4 — Render

Only layouts and formats listed in `templates_built` can be rendered. For every ad
and every format, call `creative_render` with: `client_id`, `batch_id`, `layout`,
`format`, `slots` (approved copy; image slots take an image_id or asset_id) and
`name` (naming below, without the size).

The tool returns the PNG link, a preview image of the ad (look at it) and these
automatic checks: `caps` (slot over its character cap), `overflow`, `safe_zone`
(story: nothing readable in the top 14% or bottom 20%), `min_size`, `empty_band`,
`punctuation` (¿ ¡) and `placeholder`. Spelling, accents and contrast are not
checked automatically: you check them in Step 5. Fix every failed check by changing the copy (shorter line) or the image crop, never
by asking for smaller text, and render again. Maximum two fix rounds per file,
then report what remains.

**Naming:** pass `name` = `{Concept}_{Layout}_{Variant}`, e.g. `Product B_L01_1`.
The tool adds the size (and `_cardN` for carousels): `Product B_L01_1_1200x1200.png`.
The name without the size is the ad name the operator uses on the platform.

## Step 5 — QA (look at every file)

Open each rendered file and check, in this order:

1. Copy is exactly the approved copy: spelling, accents, opening ¿ and ¡, case.
2. Every claim is in `proof.md` and not blocked; examples carry "Ejemplo".
3. No line states the viewer's age or personal situation.
4. Brand: logo, colours, fonts, one highlight, CTA wording as in `brand.md`.
5. Layout: alignment consistent (a centred layout has a centred CTA), even
   margins, no large empty area (more than 15% of the canvas) that the layout
   does not intend.
6. Image: face and subject not cropped badly in any format; no text, letters or
   artefacts inside the generated image; hands and faces look natural.
7. Story: nothing readable under the platform's top and bottom bars.

Fix and re-render anything that fails. A file that still fails is reported, not
delivered.

## Step 6 — Deliver

1. Call `creative_save` with `client_id` and `batch_id`. It puts every render whose
   checks all passed in the client's Drive folder `Creatives/<batch_id>/` and returns
   the folder link, the delivered files and the files not delivered with their
   failed checks. (Work files stay in `Creatives/<batch_id>/_work/`.)
2. Reply with exactly this message:

```
Creatives — <client> — batch <batch_id>
Folder: <Drive link>
<n> ads · <n> files
<file name>
<file name>
…
Not delivered: <file — reason, or "none">
Claims to add to proof.md: <…, or "none">
```

Nothing is uploaded to any ad account. The operator uploads the files himself.

## Changes after delivery

If the operator asks for changes to delivered ads: apply them, re-render only the affected
files with `_r2` (then `_r3`…) added before the size, e.g.
`Product B_L01_1_r2_1200x1200` (never overwrite a delivered file), run Step 5
on them, and deliver again with `creative_save`.
