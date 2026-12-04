---
name: ads-creative-audit
description: >
  Cross-platform creative quality audit for Spanish clients. Reports creative
  fatigue and scaling verdicts from the canonical modules, plus Andromeda
  similarity risk, LinkedIn Thought Leader adoption, format diversity gaps, and
  refresh cadence violations. Activate when user says "creative audit", "ad
  creative review", "creative fatigue", "creative quality", or asks to review
  ads visually.
---

# Cross-Platform Creative Audit — Spain

Reads creative performance data from the MCP and scores each active platform's
creative portfolio. Thresholds come from `.claude/references/benchmarks-spain.md`;
format specs come from `.claude/references/platform-specs.md`.

## Required Inputs

- `client_id` — resolved via `list_clients`
- `date_range_start` / `date_range_end` — default 30 days (need ≥ 14 days for
  fatigue detection)
- Fail fast on missing input.

## Data Collection (MCP Tools, parallel)

**Meta:**
1. `get_meta_ad_performance` — per-ad time series (impressions, clicks, CTR)
2. `get_meta_creative_metadata` — object_type / body / title / CTA / image_url
3. `get_meta_creatives_for_analysis` with `top_by=spend` — enriched assets
   with base64 images / video frames for the highest-spend ads (cap 20)

**LinkedIn:**
4. `get_linkedin_ads_creative_performance` — per-creative engagement breakdown

**Google (lightweight):**
5. `get_google_ads_campaign_performance` — no asset-level tool yet; audit
   structural compliance (RSA guidance) against `platform-specs.md` only

## Scoring Weights

```
Format Diversity      25%
Fatigue Signals       25%
Platform Compliance   20%
Refresh Cadence       15%
Volume                15%
```

## Check List (CR-01 … CR-15)

### Meta Creative
- **CR-01** Format diversity ≥ 3 formats active (image, video, carousel,
  collection) — High
- **CR-02** ≥ 5 creatives per ad set — High
- **CR-03** Fatigue + scaling zone: read both verdicts from the canonical
  modules (see "Creative Verdicts" below). Never recompute — Critical
- **CR-04** Andromeda diversity: review top-20 enriched creatives; flag
  accounts whose visual / concept overlap suggests > 60% similarity (same hook,
  same product shot, same layout with colour swaps) — High
- **CR-05** Hook strength — measure it, don't eyeball it. `hook_rate` =
  `video_view` / impressions; `hold_rate` = `thruplay` / `video_view`. Read
  against the account's own baseline. Use frames only to explain *why* a hook
  rate is low, never to assert that it is — High
- **CR-06** UGC / testimonial content tested — Medium
- **CR-07** Headline ≤ 40 chars, primary text ≤ 125 chars (inspect metadata) — Medium
- **CR-08** Refresh cadence 14–21 days on high-spend ad sets — High
- **CR-09** Captions / subtitles present on videos — Medium
- **CR-10** Advantage+ Creative enhancements enabled — Medium

### LinkedIn Creative
- **CR-11** Thought Leader Ads share ≥ 30% of LinkedIn budget — High
- **CR-12** ≥ 2 formats tested (single image, carousel, video, document) — High
- **CR-13** Creative refresh 4–6 weeks; flag creatives > 6 weeks with
  engagement_rate declining — Medium

### Google Creative
- **CR-14** RSA: ≥ 8 headlines, ≥ 3 descriptions, Ad Strength ≥ "Good" — High
- **CR-15** Extensions: Sitelinks ≥ 4, Callouts ≥ 4, Structured snippets, Image — Medium

## Cross-Platform Synthesis

After scoring each platform individually, produce a synthesis:

- **Volume gap** — which platform is under-creative-ed given spend?
- **Format gap** — which formats are missing per platform (reference the
  Format Diversity Matrix in `platform-specs.md`)
- **Fatigue risk** — list creatives past their refresh cadence sorted by spend
- **Production priority list** — next 5 creatives to produce, ranked by expected
  impact (fatigue replacement first, then format gaps, then Andromeda diversity)

## Creative Verdicts — do not compute these here

Two orthogonal axes, both owned by code. See
`.claude/references/paid-media-diagnostics.md` §6 for the decision table.

| Axis | Question | Owner |
|---|---|---|
| **Level** | Is CPA distinguishable from target at this spend? | `scripts/lib/creative-scaling.ts` → KILL / WAIT / SCALE |
| **Trend** | Is a currently-acceptable ad decaying? | `scripts/lib/creative-fatigue.ts` → healthy / watch / fatigued |

Those modules are the **sole authority** for every threshold. This skill reports
their verdicts and reasons about them — it never reimplements them, and never
restates a number they own.

Fatigue is a **replacement** trigger, never a kill trigger. `SCALE + fatigued` is
the highest-value brief slot: clone the angle, fresh execution.

On Meta, confirm a fatigue verdict with the three-signal composite in
`.claude/references/meta-diagnostics.md` — frequency is primary, corroborated by
link-CTR decline and distribution decline at flat budget.

## Video assets: Drive is the source, Meta is the fallback

Two routes reach a video, and which one works is a per-account fact.

- **Drive (primary).** When the client sets `creatives.video_source_policy:
  "drive_first"`, both the live-ad path and the sheet path first look for a file in
  the client's Drive folder whose name matches the **ad name**
  (`P014_UGC_01_02_Lidia.mp4` ↔ the ad of that name; the ad's market/objective
  prefix is tolerated). Ambiguous matches fail closed — analysing the wrong
  creative is worse than analysing none.
- **Graph API (fallback).** Used when Drive has no confident match. On accounts
  whose videos are **Page-owned** it returns `(#10) Application does not have
  permission` for every asset, so it cannot be relied on.

**Images are unaffected** — they come from the ad account and work fine. This is a
video-only concern.

**LeadGenCo is `drive_first`.** Its live-ad videos are Page-owned, so before Drive the
live-ad path produced nothing but `(#10)` warnings. With Drive wired it returns
full-resolution frames (verified 2026-08-18: 4 ads → 16 JPEG frames at 1080×1920,
zero warnings).

Do not treat a Drive miss as an error. The folder is a young workflow and does not
hold the whole back catalogue, so older ads fall through to the Graph API and may
genuinely have no retrievable video. Report that plainly and analyse on metrics and
copy alone — **never describe a video you could not decode.**

Do not rely on the sheet's stored `asset_url`: for LeadGenCo those cells hold expired
Meta CDN links, and the sheet is not kept current.

## Output

Write to `./reports/<client_id>/<YYYY-MM-DD>-creative-audit/CREATIVE-AUDIT-REPORT.md`.

First non-empty line:

```
SCORE: <0-100>/100 GRADE: <A|B|C|D|F> CLIENT: <client_id> SCOPE: creative PERIOD: <start>..<end>
```

Sections:
1. Per-platform score bars
2. **Fatigue alerts** — table of fatigued creatives with creative_id, spend,
   CTR trend, recommended action
3. **Format diversity gaps** per platform
4. **Andromeda similarity assessment** (Meta)
5. **Production priority list** — ranked next 5 creatives to produce
6. Quick Wins (format conversions, CTA changes, caption additions)

## Non-Negotiables

- Read fatigue and scaling verdicts from the canonical modules. Never
  reimplement, never restate their thresholds
- Never use all-clicks CTR — link clicks only (see core reference §1)
- Reference `platform-specs.md` for format dimensions — never invent specs
- Weight fatigue Critical, Andromeda diversity High — these drive most Meta decline
- Concentration is measured over ad IDs, which is a **lower bound** on Meta:
  visually similar ads share one Entity ID and one retrieval ticket. Record the
  caveat with the number
