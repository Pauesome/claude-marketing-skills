---
name: creative-generate
description: >
  Turn a briefs.json (from creative-brief-builder) into finished, text-bearing
  ad images via Higgsfield — the stage-5 generate + post-finish step. Submits a
  Higgsfield image job per concept × format (default z_image, cheapest), downloads
  the render, and composites the brand overlay (logo + hook w/ keyword highlight +
  CTA pill + reassurance) in POST. Ends at a human QA gate — never auto-launches.
  Activate when the user says "generate the ads", "render the briefs", "make the
  creatives", "generate with Higgsfield", or "creative generate".
---

# Creative Generate — Higgsfield stage

Stage 5 (+ post-finish) of the creative loop. Consumes the **brief contract** from
`creative-brief-builder`; the gen model is a pluggable adapter behind it. Rules +
brand systems live in `.claude/references/creative-brief-rules.md`.

**Deterministic scripts do the work — do NOT hand-roll gen/caption logic:**
- `scripts/creative/build_ads.py` — orchestrates gen + download + caption per render
- `scripts/creative/caption.py` — the POST overlay (reusable, brand-driven)

## Prerequisites (one-time)

- Higgsfield CLI installed + authed: `npm i -g @higgsfield/cli` then
  `higgsfield auth login` (interactive browser — the user runs it).
- A workspace selected: `higgsfield workspace set <id>` (free plan has ~10 credits).
- `python3` + `Pillow` (already present). ffmpeg not needed here.

## Required Inputs

- `briefs.json` — array of the brief schema (see the reference). Produced by
  `creative-brief-builder`.
- `--out <dir>` — output directory (under `reports/<client>/<date>-briefs/renders`).
- `--model` (optional) — default `z_image` (cheapest, ~0.15 cr). Step up to
  `nano_banana_2` (~2 cr, better photoreal) for hero shots; `text2image_soul_v2
  --soul-id <id>` for cross-format identity lock.

## Cost discipline (free plan is tiny — check first)

- ALWAYS run `--dry-run` first: prints `higgsfield generate cost` per render, no
  spend. Confirm the total against `higgsfield account status` credits.
- Model costs (image, 9:16): `z_image` ~0.15 · `nano_banana_2_lite` ~1 ·
  `nano_banana_2` ~2 · `gpt_image_2` ~7. `text2image_soul_v2` ~0 but needs a Soul.
- Default to `z_image`. Only escalate a model on explicit request or a QA reject.

## Workflow

```
# 0. dry-run cost check
python3 scripts/creative/build_ads.py --briefs <briefs.json> --out <dir> --dry-run

# 1. generate + caption all renders (each concept × {9:16, 1:1})
python3 scripts/creative/build_ads.py --briefs <briefs.json> --out <dir> [--model z_image]
```

Per render the orchestrator: submits `higgsfield generate create <model> --prompt
"<base + framing>" --aspect_ratio <fmt> --wait --json`, downloads `result_url`,
then `caption.py` draws the `post` block. Writes `<tag>_raw.png` (clean render),
`<tag>.png` (final with text), and a `manifest.json`.

## Post overlay (caption.py — text/logo NEVER gen'd)

Reads the brief's `post` block: logo (PNG asset if provided, else text wordmark),
headline lines with **keyword-only highlight box**, CTA pill, reassurance line,
palette. Positions everything in the safe zone (portrait vs square geometry).
Downscales to 1080-wide delivery.

**Brand-exact needs three assets** (from the client's brand kit / Drive folder):
logo PNG (transparent), brand font (TTF/OTF), exact hexes. Pass `logo.png` and
`font` paths in the brief `post` block. Without them it falls back to a text
wordmark + system bold + approximated palette (fine for internal review, not final).

## Cross-format consistency

`z_image` gives same casting/vibe but a DIFFERENT person per render. Acceptable for
separate placements. For the SAME person across 1:1 + 9:16, train a Soul once
(`higgsfield-soul-id`) → generate both with `text2image_soul_v2 --soul-id <id>`.

## Output + QA gate

- `reports/<client>/<date>-briefs/renders/`: `<tag>_raw.png`, `<tag>.png`, `manifest.json`.
- **STOP at human QA.** Present the finals; the human approves/rejects before any
  launch. Never upload to the ad platform automatically — creative spend risk.
- Log approve/reject reasons back to memory to tune future briefs.

## Hard Rules

- **Dry-run before spend.** Never generate without confirming cost vs credits.
- **Default z_image.** Escalate models only on request or QA reject.
- **Text + logo in POST**, always — never in the gen prompt.
- **Human QA gate before launch** — no auto-spend.
- Reports dir is gitignored — assets are working deliverables.
- Keep consuming the brief schema unchanged — it's the contract.
