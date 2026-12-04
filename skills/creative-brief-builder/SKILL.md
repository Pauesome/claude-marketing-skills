---
name: creative-brief-builder
description: >
  Build a batch of ad-creative briefs for a Spanish client, grounded in real
  performance + creative-asset data. Pulls the scaling-map SCALE/KILL zones,
  looks at the actual winning creatives (full-video-arc frame decode), clusters
  angles, allocates replacement + test slots, and writes gen-ready briefs
  (concepts × both formats, safe zone, logo/copy in post, sector compliance).
  Gen-ready for a later Higgsfield stage. Activate when the user says "build
  briefs", "creative brief", "brief from winners", "new creatives", "brief the
  next batch", or "creative brief builder".
---

# Creative Brief Builder — Spain

Codifies the stage-4 brief-synthesizer workflow: DIAGNOSE → SEE THE WINNERS →
CLUSTER → ALLOCATE → BRIEF. All rules (format, safe zone, prompt style, compliance,
brand systems, brief schema) live in `.claude/references/creative-brief-rules.md` —
read it first, don't restate its rules here. Sector compliance defers to
`compliance-eu-spain.md`.

The brief JSON schema is the **contract**: this skill produces it; a later
`creative-generate` skill feeds it to Higgsfield. Keep the schema stable.

## Required Inputs

- `client_id` — resolve via `list_clients`.
- `date_range_start` / `date_range_end` — default last 90 days (need enough spend
  for the scaling map to separate zones).
- `target_cpa` (optional) — for the scaling map. Default: the client's known
  target (LeadGenCo ≈ €8), else the window's blended CPA.
- `count` (optional) — number of concepts. Default: derive from the demand
  forecast; fall back to 3.
- Fail fast on missing `client_id`. No mid-skill prompts.

## Context Loading (mandatory — three-file rule)

Read all three before anything else (per CLAUDE.md):
1. `clients/briefs/<client_id>.md` — sector, ICP, products, compliance, brand.
2. `clients/state/<client_id>.md` — live campaigns, budgets, recent scores.
3. Top 10 entries of `clients/logs/<client_id>.md` — recent history.

If `state`/`logs` missing, note "no memory yet" and proceed with brief-only context.

## Data Collection (MCP tools)

**1. Diagnose — what to replace / replicate:**
- Reuse the scaling map (`scripts/build-creative-snapshot.ts` already emits
  `scaling_map`, or read the latest via the db-creative read path). SCALE zone =
  angles to replicate; KILL zone = ads to replace. If KILL is empty (losers
  already paused), replicate the top SCALE angles.
- Optional: fatigue verdicts for refresh-risk winners.

**2. Demand — how many:**
- `scripts/poc/creative-demand-forecast.ts` → target creatives/month + testing-%.
  Split the `count` into replacement vs test slots by that ratio.

**3. See the winners (mandatory — look, don't guess):**
- For the top SCALE ads, get creative metadata (`get_meta_creative_metadata`) →
  angle / format / CTA / object_type.
- For video winners, `get_meta_creatives_for_analysis` (Sheet path) with
  `extract_video_frames=true`, `hook_duration_s=30`, `frame_count=12`,
  `include_inline_images=true`, `limit` small (1–2). VIEW the frames; decode the
  4-act arc (hook / promise / demo / payoff). See the reference.
- Avoid `get_meta_creative_assets_enriched` for video (`(#10)` permission on the
  ad-API video source). Images are fine either way.

## Synthesis (stage-4 logic — see reference for full rules)

1. Cluster winners by angle (SCALE zone + names + what you saw in the frames).
2. Allocate slots: replacement (same angle as killed/fatigued, fresh execution) +
   test (novel angles), split by the demand forecast's testing-%.
3. Write each concept: `base_prompt` (EN, UGC-authentic not editorial),
   two `framing_prompt`s (1:1 + 9:16, reserving safe-zone empty space), and the
   `post` block (logo placement, ES headline/CTA/reassurance, brand palette).
4. Constraint pass: sector compliance + brand system into every concept.

## Output

Write to `./reports/<client_id>/<YYYY-MM-DD>-briefs/BRIEFS.md` plus a machine-
readable `briefs.json` (array of the brief schema) for the future gen stage.

First non-empty line of BRIEFS.md:

```
BRIEFS: <n_concepts> RENDERS: <n_concepts*2> CLIENT: <client_id> ANCHORS: <top angles> PERIOD: <start>..<end>
```

Sections:
1. **Grounding** — the SCALE anchors table (ad, CPA, signal) + what the winning
   frames showed (the decoded formula).
2. **Concepts** — each with base_prompt, both framing lines, post spec (logo/
   copy/reassurance/palette), compliance notes, data anchor + rationale.
3. **Render list** — n_concepts × {1:1, 9:16}, noting logo+copy = post.
4. **Next** — paste order (highest-confidence anchor first), what to judge
   (realism, cross-format consistency, safe-zone usability).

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

## Hard Rules

- **See the winners before writing prompts.** Never brief from ad names alone —
  view the actual creative frames.
- **Both formats per concept**, always. Fewer concepts, both formats each.
- **Logo + copy in POST**, never in the gen prompt.
- **UGC-authentic** for hooks — negate stock/studio/retouch in prompts.
- **Anchor to data** — every concept cites a SCALE winner or a named kill/fatigue
  slot. No un-grounded "creative ideas".
- **Compliance is a hard filter** — for Financial (LeadGenCo), no guaranteed amounts,
  no cash/frailty, product accuracy (Product A ≠ Product B), always a
  reassurance line.
- **Keep the brief schema stable** — it's the contract the gen stage binds to.
- Reports dir is gitignored; briefs are working deliverables (move to `docs/` if
  they need tracking).
