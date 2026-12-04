# Creative Brief Rules — production reference

Single source of truth for building ad-creative briefs. The `creative-brief-builder`
skill (and later a `creative-director` agent + `creative-generate` Higgsfield stage)
read this so the rules live in one place. Sector compliance defers to
`compliance-eu-spain.md`; format dimensions to `platform-specs.md`.

## The contract: brief schema (stable interface)

Everything upstream produces this; any downstream renderer (Higgsfield, a designer,
Canva) consumes it. Do NOT change field names casually — the gen stage binds to them.

```json
{
  "concept_id": "leadgenco-2026-07-15-A",
  "angle": "UGC qualifying hook",
  "slot_type": "replacement | test",
  "anchor": "P008_PRODUCT A (SCALE €5.94, 467 conv)",  // data provenance
  "asset_type": "image",
  "base_prompt": "<EN scene, format-agnostic>",
  "renders": [
    { "format": "1:1",  "size": "1080x1080", "framing_prompt": "<composition line>" },
    { "format": "9:16", "size": "1080x1920", "framing_prompt": "<composition line>" }
  ],
  "post": {
    "logo": { "required": true, "placement": "top | bottom safe zone" },
    "headline_es": "…",
    "cta_es": "…",
    "reassurance_es": "…",           // compliance-safe line, sector-dependent
    "palette": "brand tokens"
  },
  "safe_zone_pct": 80,
  "compliance_notes": ["…"],
  "rationale": "why this concept, tied to the data anchor"
}
```

Unit is the **CONCEPT** (one scene) → **2 renders** (both formats). Prefer FEW
concepts, both formats each — never many one-off single-format images.

## Delivery rules (client-imposed — non-negotiable)

- Formats: ONLY **1:1 (1080×1080)** and **9:16 (1080×1920)**. Every concept in BOTH.
- **Safe zone ~80%**: subject + focal detail centred; leave empty margins
  (esp. top/bottom on 9:16) — app UI, logo, and copy overlap the borders otherwise.
  The framing_prompt must explicitly reserve empty space for logo/copy.
- **Logo + on-screen copy are added in POST**, never generated. Gen models mangle
  text and logos. Gen the clean scene; composite brand + copy after.
- Images only for now (video skipped). Keep the schema video-ready (`asset_type`).

## Prompt style (learned from winners)

- **Scene prompt in EN** (models perform better), **on-screen copy in ES**.
- **UGC-authentic beats editorial gloss.** The proven scroll-stoppers are real,
  slightly imperfect people (handheld selfie feel, real skin texture, real
  locations, natural/overcast light) — NOT polished studio/stock. Prompt for
  documentary realism; explicitly negate "stock model / studio lighting / retouch".
- Anchor every concept to a real winner (see "See the winners").

## Angle-anchoring + slot allocation (stage 4 logic)

1. **Cluster** current winners by angle (from the scaling map SCALE zone + names).
2. **Replacement slots** — each fatigued/killed ad → 1 brief, SAME angle, fresh
   execution. If the kill list is empty (losers already paused), replicate the
   top SCALE angles to expand volume + pre-empt fatigue.
3. **Test slots** — a fraction (from the demand forecast's testing-%) → novel /
   under-used angles.
4. **Constraint pass** — inject brand + sector compliance into every concept.

Deterministic: clustering, slot counts, format mapping. LLM: base_prompt, copy,
angle naming.

## See the winners (mandatory before writing prompts)

Don't brief from ad names alone — look at the actual creatives.

- `get_meta_creatives_for_analysis` (Sheet path, direct CDN URLs) with
  `extract_video_frames=true`. Use `hook_duration_s=30` + `frame_count=12` to get
  the **full-video arc**, not just the hook.
- This WORKS (ffmpeg frame extraction). The `get_meta_creative_assets_enriched`
  ad-API path fails with `(#10) permission` on video source — avoid it for video.
- **Decode the formula.** Winning LeadGenCo videos follow a 4-act arc:
  **HOOK** (UGC senior + qualifying question) → **PROMISE** (value in <1 min) →
  **DEMO** (literal simulator screen-recording) → **PAYOFF** (happy senior
  lifestyle + reassurance + end-card CTA). Extract the transferable elements into
  static image concepts.

## Compliance

Defer to `compliance-eu-spain.md`. Sector highlights:

- **Financial (LeadGenCo — EU Special Ad Category):** NO guaranteed amounts
  ("hasta ~90% del valor", never "90% garantizado"); NO cash/money imagery
  (predatory on elderly); NO medical/frailty; dignified autonomous seniors.
  Always carry a reassurance line ("estimación orientativa y sin compromiso").
  Product accuracy: Product A = loan, keeps ownership; Product B =
  sells bare ownership, keeps lifetime use; Product C = sells Product B
  for monthly income. Never conflate.

## Brand systems (post-composite spec)

Decoded from live winners — use for the POST step (logo/copy/palette).

### LeadGenCo
- Wordmark: `leadgenco` lowercase, top-center (white on photo, dark on light bg).
- Palette: lavender, sage green, dark green, **lime-yellow highlight**.
- White rounded cards with dark-green text; keyword highlights in purple/lime boxes.
- CTA: rounded pill (e.g. `¡Descúbrelo!`). Outlined lime eye icon accent.
- Simulator lives at `calculadora.somosleadgenco.com`.

_(Add other clients' brand systems here as they're decoded.)_

## Gen-readiness (Higgsfield later)

The brief's `base_prompt` + `renders[].framing_prompt` + `post` block are the exact
inputs a `creative-generate` skill will pass to Higgsfield MCP (submit → poll →
land). No brief changes needed when gen is wired — Higgsfield is a stage-5 adapter
behind this contract. Human QA gate always precedes launch; never full-auto spend.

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
