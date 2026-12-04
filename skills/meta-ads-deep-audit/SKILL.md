---
name: meta-ads-deep-audit
description: >
  Deep Meta Ads audit covering Facebook and Instagram for Spanish-market
  accounts. Evaluates delivery-blocking errors, Pixel/CAPI health, Event Match
  Quality, Andromeda creative diversity, creative fatigue, account structure,
  and audience targeting. Activate when the user says "audit my Meta Ads",
  "Facebook Ads audit", "Instagram audit", "Advantage+ review", or asks whether
  anything is wrong with a Meta account.
---

# Meta Ads Deep Audit — Spain

Systematic review of a Meta Ads account across two MCP servers.

## Precondition — the framework

This skill applies the method in **`meta-ads-framework`**; it does not carry its
own copy. Load that skill first and read the reference files it names.

**If `meta-ads-framework` is not available, stop and say so.** Do not proceed on
generic Meta best practice — it contradicts these accounts' rules in
load-bearing ways, and a confident wrong recommendation is worse than none.

Then call `get_client_context` (framework Step 0) and resolve `client_id` →
`ad_account_id` before any `meta-mcp` call.

### What to read there

- `meta-mcp-tool-map.md` — which server owns which job, the call conventions, the failure semantics. **Read before the first tool call** — getting `client_conversation_id` or the date parameters wrong wastes the whole run
- `paid-media-diagnostics.md` — the identity, the funnel rungs, the gate order, the two creative axes, the statistical gates. **This skill applies that engine; it does not restate it**
- `meta-diagnostics.md` — Meta driver map, structure rules, metric definitions, dated platform facts
- `creative-verdicts.md` — what the two verdict axes claim, and the input traps that turn a correct verdict into a wrong report
- `benchmarks-meta-spain.md` — rate benchmarks, scoring scale, budget minima
- `compliance-eu-spain.md` — EU consent policy, CMP requirements, Special Ad Categories
- `platform-specs.md` — creative specs and Andromeda diversity

Framework rules 1–3, 5, 6, 8 and 10 bind this skill directly.

Different shape from `meta-ads-anomaly-diagnostic`: that skill starts from a
known problem and asks "what explains it?". This one asks "is anything wrong?".

## Diagnostic ordering

Work the gate order from the core reference — Trust → Delivery → Price →
Attention → Transit → Persuasion → Value. A failure at one rung makes every rung
below it a symptom, so report the highest broken rung as the finding and the
rest as consequences. An audit that lists 47 independent checkboxes without this
ordering is not an audit, it is an inventory.

Metrics per rung, and the Meta fields behind them, are in the Meta layer. Two
that matter most:

- **Attention** — `link_ctr` (never all-clicks CTR), `hook_rate`, `hold_rate`
- **Transit** — `lpv_rate`, cost per LPV. Skip entirely for Instant Form ads:
  the stage does not exist there and scoring it reads as a total leak

## Required Inputs

- `client_id` — resolved via `list_clients`
- `date_range_start` / `date_range_end` — default 30 days, min 14 days
- Fail fast on missing input; no mid-audit prompts.

Resolve `client_id` → `ad_account_id` via `get_client_context` before any
`meta-mcp` call. If the registry holds no ad account, stop and say so — do not
guess an ID.

## Account context

Pull business type (B2C/D2C/lead-gen), product category, Special Ad Category
exposure (financial, healthcare/wellness, housing, employment, credit), and any
brand-tone notes from `get_client_context`. Use it to frame every finding. If
the context is thin, proceed with generic benchmarks and name the gap in the
report rather than inventing the missing context.

`ads_insights_advertiser_context` gives Meta's own read of the funnel and can
corroborate, but it is Meta's inference, not the client's stated position — do
not let it override the registry.

## Andromeda Awareness (Oct 2025)

Meta's Andromeda engine clusters creatives with > 60% similarity and suppresses
delivery of near-identical ads. 100 minor variations perform no better than 10
genuinely distinct concepts. Flag any ad set relying on iterative colour /
text swaps instead of distinct concepts.

## Data Collection

### Gate 0 — before any scoring

**`ads_get_errors`** on the ad account, which returns delivery-blocking errors
for every child entity. A disapproved ad, a rejected creative or a payment-level
block makes the rest of the audit a fiction: the account is not failing to
perform, it is failing to run. Any hard error is reported before the score, not
inside it.

This tool does not cover disabled or restricted accounts, ad rejection appeals,
or pacing/optimisation problems. Absence of errors here is not a clean bill of
health for those.

### Then, in parallel

**From `mcp-paid-media`:**

1. `get_meta_campaign_performance` — campaign × day
2. `get_meta_ad_performance` — ad-level metrics with funnel rungs, `reach`,
   `creative_id`
3. `get_meta_adset_performance` — ad-set level performance, configuration, and
   learning-phase economics
4. `get_meta_creative_metadata` — object_type / title / body / image_url
5. `get_meta_creative_assets_enriched` — for top-spending ads, base64 assets +
   video frames for visual similarity assessment (cap at 20 ads)
6. `get_creative_verdicts` — **the** kill / hold / scale authority. Never
   recompute either axis. Read `target_source`, `conversion_basis`,
   `active_only` and the window off the response before interpreting anything —
   see `creative-verdicts.md`. A verdict set built on a blended target, or on
   active ads only, answers a narrower question than the audit is asking.
7. `get_meta_anomaly_signal` — rolling-baseline Z-score across CTR, CPM, CPC,
   CPA, spend, conversions. Run before the deep dive to triage the period; any
   `severe` flag appears in the executive summary.

**From `meta-mcp`:**

8. `ads_get_ad_entities` — entity **configuration**: status, budget mode, daily
   vs lifetime budget, optimisation goal, bid strategy, attribution spec,
   targeting, Advantage+ flags. This is what the AIO server does not carry, and
   it is what half the structure checks below actually need.
9. `ads_get_dataset_quality` + `ads_get_dataset_stats` — per-event EMQ,
   match-key coverage, and BROWSER-vs-SERVER event volumes. First-party data,
   replacing any inferred EMQ. Stats lookback is capped at 28 days.
10. `ads_get_opportunity_score` — account-level score (0–100) plus the active
    recommendations queue. Recommendations feed Quick Wins.
11. `ads_insights_auction_ranking_benchmarks` — quality / engagement /
    conversion ranking per ad. Supporting signal for fatigue; also flags
    auction overlap between ad sets.

Optional cross-source:
- `get_hubspot_deals` — verify lead handoff if the account runs Lead Ads
- `get_ga_events` — verify Meta-sourced sessions hit expected conversion events

## Audit Categories & Weights

| Category | Weight |
|---|---|
| Pixel / CAPI Health | 30% |
| Creative (Diversity & Fatigue) | 30% |
| Account Structure | 20% |
| Audience & Targeting | 20% |

Delivery-blocking errors from Gate 0 sit outside the weighting. They are
reported first and cap the grade at D until cleared.

## Critical Checks (severity × 5.0)

- **M-ER1** No delivery-blocking errors on any active entity (`ads_get_errors`)
- **M-PX1** Meta Pixel installed and firing (verify via GTM tags if available)
- **M-PX2** CAPI active (without it: 30–40% post-iOS-14.5 data loss)
- **M-PX3** The primary conversion event fires from BOTH browser and server —
  call `ads_get_dataset_stats` with `aggregation: "event_source"`, then re-call
  with `event_source: "SERVER_ONLY"` + `event_name: "<primary event>"`. A server
  share near zero means no deduplication is possible and every browser-side loss
  (CMP block, adblock, ITP) is unrecoverable. Note: a server event under a
  *different* event name does NOT pair with the browser event — dedup requires
  the same `event_name` plus a shared `event_id`.
- **M-PX4** EMQ ≥ 8.0 on the primary conversion — read
  `event_match_quality.composite_score` (0–10) per event from
  `ads_get_dataset_quality`. Always report `match_key_feedback` next to it:
  coverage gaps in `email` / `ip_address` / `user_agent` / `fbc` / `fbp` are the
  cause, and the remedy list. Grade: ≥8 GREAT, ≥6 GOOD, ≥4 OK, else POOR.
- **M-CR1** Creative format diversity ≥ 3 formats active
- **M-CR2** Creative verdicts: read the level axis (KILL / WAIT / SCALE) and
  the trend axis (fatigued / watch / healthy / **insufficient**) from
  `get_creative_verdicts`. Never recompute either, and never quote their
  thresholds. Report both axes per ad — never a single blended creative score.
  Three reporting requirements, all mandatory:
  - State `target_source`. Under a blended target, SCALE means "above this
    account's own average", not "hitting the business target"
  - Report the count of `insufficient` trend verdicts separately. Folding them
    into "no fatigue detected" is how this check produces a falsely clean result
  - Zero KILL verdicts may mean no cheap failures, or may mean nothing has spent
    enough to be judged. Distinguish the two explicitly
  A `below_average_count ≥ 2` from the auction rankings is a supporting signal,
  not a verdict. Ad-set-level saturation uses the three-signal composite with
  frequency primary — that is a **different finding** from a per-ad fatigue
  verdict and must not be merged into one sentence. See the unresolved
  doctrinal conflict in `creative-verdicts.md`.
- **M-OS1** Account Opportunity Score ≥ 70. Below 50 = critical, 50–69 =
  warning, 70+ = pass. Surface top 3 recommendations by estimated lift in
  Quick Wins.
- **M-AN1** No `severe` anomaly flags for the period. A severe spike or drop in
  spend, CPA or conversions surfaces in the executive summary before any
  structural finding.
- **M-ST1** Learning Limited ad sets < 30%

## Full Check List

### Pixel / CAPI Health (30%)
- M-PX5 All standard events configured (ViewContent, AddToCart, Purchase, Lead)
- M-PX6 Custom conversions created for non-standard events
- M-PX7 Aggregated Event Measurement (AEM) configured for iOS
- M-PX8 Domain verification completed
- M-PX9 Server-side events include customer_information parameters (em, ph, fn, ln, ct, st, zp, external_id)
- M-PX10 Pixel fires with correct currency (EUR) and value parameters
- M-PX11 Offline Conversions API not in use (discontinued May 2025 — migrate to CAPI)
- M-PX12 CMP integration active (Cookiebot/OneTrust/Didomi/Funnel/Iubenda — required by Meta EU User Consent Policy)
- M-PX13 Event-level consent state passed on every CAPI event

### Creative — Diversity & Fatigue (30%)
- M-CR3 ≥ 5 creatives per ad set
- M-CR4 Genuinely distinct concepts ≥ 10 across the account (Andromeda diversity)
- M-CR5 Video ≤ 15 s Stories / Reels, ≤ 30 s Feed
- M-CR6 UGC / testimonial creative tested
- M-CR7 Dynamic Creative Optimization (DCO) tested — read `is_dynamic_creative`
  from `ads_get_ad_entities` rather than inferring from ad names
- M-CR8 Headline ≤ 40 chars, primary text ≤ 125 chars
- M-CR9 Creative refresh cadence every 14–21 days on high-spend ad sets
- M-CR10 Advantage+ Creative enhancements enabled where appropriate
- M-CR11 Captions / subtitles on all video (accessibility + sound-off)
- M-CR12 Hook within first 1–3 seconds (video)

### Account Structure (20%)
- **M-ST2 Segmentation justified.** Every **audience** split must be justified by
  budget control or compliance, and must clear 50 optimisation events / 7 days.
  Splits that clear neither are net-negative — report the learning cost and the
  budget needed, `(target CPA × 50) ÷ 7`. **Functional** splits (testing vs
  winners) need no justification and must never be scored as fragmentation.
  Do **not** score raw campaign count — per-product/persona segmentation is
  frequently deliberate
- **M-ST2b No creative live in two ad sets sharing an audience.** One Entity ID,
  two bidders, self-inflicted auction pressure. Check for shared ad names across
  testing and winner ad sets. `ads_insights_auction_ranking_benchmarks` flags
  high auction overlap directly — use it to corroborate
- **M-ST3 ABO hygiene** (where the account is ABO by policy, do not recommend
  CBO): budget per ad set ≥ 5× target CPA, no recent learning resets from edits,
  no ad set in permanent Learning Limited. Read the budget mode from
  `ads_get_ad_entities` — do not assume it
- M-ST4 Budget per ad set ≥ 5× target CPA
- M-ST5 Ad set audience overlap < 30%
- M-ST6 Attribution spec consistent across ad sets — a mixed 7d-click / 1d-view
  estate makes cross-ad-set CPA comparison invalid
- M-ST7 Campaign naming consistent
- M-ST8 Exclusions set: converters excluded from prospecting, retargeting pools
  separated

### Audience & Targeting (20%)
- M-AU1 Prospecting 7-d frequency < 3.0
- M-AU2 Retargeting 7-d frequency < 8.0

  Both are **window** metrics: query the 7 days directly, never sum or average a
  daily series, and never source them from an hourly query (which returns 0 by
  design). A response with no reach means frequency is **unknown** — check the
  13-month reach retention boundary and the reach throttle before recording it
  as missing data. Mechanics in `meta-diagnostics.md`.
- M-AU3 Custom Audiences exist: website visitors, customer lists, engagement
- M-AU4 Lookalike Audiences: multiple seed sizes tested (1%, 3%, 5%)
- M-AU5 Advantage+ Audience — **population-changing**. May be recommended, but
  non-adoption is never scored as a plain failure: it changes who converts, so
  CPL improves while lead quality may not. Flag as an escalation, not a fix
- M-AU6 Interest targeting broad enough for algorithmic optimisation
- M-AU7 Location targeting: Spain (and CCAA where required) with no wasted
  international spend
- M-AU8 Special Ad Category declared where applicable (housing / employment /
  credit / financial products — see `compliance-eu-spain.md`). Read
  `special_ad_categories` from `ads_get_ad_entities`; an undeclared campaign in
  a regulated vertical is a compliance failure, not a targeting one
- M-AU9 DSA `dsa_beneficiary` and `dsa_payor` populated on EU-targeted ad sets

## EMQ Remediation Guide

| EMQ | Action |
|---|---|
| 8.0–10.0 | Maintain |
| 6.0–7.9 | Add more customer_information parameters |
| 4.0–5.9 | Implement CAPI, improve data quality |
| < 4.0 | Critical: CAPI + Enhanced Matching required |

Key parameters in priority order: `em`, `ph`, `fn`, `ln`, `ct`, `st`, `zp`, `external_id`.

EMQ is reported **per event**, so name the event with every score; an
account-level "EMQ" is meaningless. Events with no `event_match_quality` block
(typically `PageView`) simply have no score — report them as not applicable, not
as zero.

## Threads Placement (Jan 2026 GA)

Currently < 0.1% of spend in Spain. Mention only if the account has declared
interest in awareness-layer expansion — do not flag as a core finding.

## Video assets: Drive is the source, Meta is the fallback

Two routes reach a video, and which one works is a per-account fact.

- **Drive (primary).** Where the account sets `creatives.video_source_policy:
  "drive_first"`, both the live-ad path and the sheet path first look for a file
  in the configured Drive folder whose name matches the **ad name** (the ad's
  market/objective prefix is tolerated). Ambiguous matches fail closed —
  analysing the wrong creative is worse than analysing none.
- **Graph API (fallback).** Used when Drive has no confident match. On accounts
  whose videos are **Page-owned** it returns `(#10) Application does not have
  permission` for every asset, so it cannot be relied on. Where an account shows
  that signature, `drive_first` is the only working route and the account config
  should say so.
- **Rendered preview (last resort).** `ads_get_ad_preview` returns the ad as it
  renders on a given placement. It does not give frame-level access, but it
  confirms what the ad actually looks like when both other routes miss.

**Images are unaffected** — they come from the ad account and work fine. This is
a video-only concern.

Do not treat a Drive miss as an error. Folder workflows rarely hold the whole
back catalogue, so older ads fall through to the Graph API and may genuinely
have no retrievable video. Report that plainly and analyse on metrics and copy
alone — **never describe a video you could not decode.**

Do not rely on a sheet's stored `asset_url`: those cells commonly hold expired
Meta CDN links and are not kept current.

## Output

Two tiers. The Slack message is the deliverable; the full report is the backing
document.

### Tier 1 — Slack message (default)

Draft a message and present it for approval. **Do not send it.** Use
`slack_send_message_draft`, or present the text in chat for the operator to
paste. Never call `send_slack_message` or `slack_send_message` without the
operator explicitly approving that specific message in that turn.

Format — under 15 lines, decision-shaped:

```
*Meta audit — <period>*
Score <n>/100 (<grade>)  ·  Spend €<n>  ·  CPL €<n>

:rotating_light: <blocking errors, or "No delivery blocks">
Highest broken rung: <rung> — <one line>

Top 3:
1. <action> — <expected effect>
2. <action> — <expected effect>
3. <action> — <expected effect>

Not checked: <what could not be verified, or "nothing">
```

The `Not checked` line is mandatory and never omitted. An audit that hides its
blind spots is worse than one that admits them.

### Tier 2 — full report

Write the full report as a file only when the operator asks for it, or when the
audit surfaces a critical finding that needs the evidence path attached. First
non-empty line:

```
SCORE: <0-100>/100 GRADE: <A|B|C|D|F> PLATFORM: meta_ads PERIOD: <start>..<end>
```

Sections:
1. Delivery-blocking errors (or explicit none)
2. Score breakdown
3. **EMQ improvement roadmap** — if any event is below 8.0
4. **Creative fatigue alerts** — every ad the trend axis flags, with its level
   axis alongside, plus the `insufficient` count and the window measured
5. Per-check findings grouped by category
6. **Andromeda diversity assessment** — distinct concept count + suppression
   risk
7. Quick Wins
8. Advantage+ adoption recommendations
9. Coverage gaps — every check that could not be run, and why

## Non-Negotiables

- Rate benchmarks cite `benchmarks-meta-spain.md`; creative verdicts cite
  `get_creative_verdicts`. Never restate their numbers — the bundled modules are
  for tracing a finding, not for copying constants into prose
- **Never compute a concept count from the verdict set** and score it against an
  account-level diversity threshold. That set is active-only; M-CR4 needs the
  full creative inventory
- **Link clicks only** for any CTR used diagnostically
- Skip the transit rung for Instant Form ads — the stage does not exist there
- No US Special Ad Category handling — use EU rules from `compliance-eu-spain.md`
- Flag Offline Conversions API as FAIL (discontinued)
- **Never recommend narrowing an audience.** Under Andromeda, narrow definitions
  constrain retrieval and raise CPM. Where two ad sets overlap, the remedy is
  merge, not exclusions
- Never compare across 2026-03-01 without flagging the attribution regime change
- Report the highest broken rung as the finding; everything below it is a
  consequence, not a separate finding
- **Never call `ads_activate_entity`, and never execute a write.** Proposals
  only — see the write posture in `meta-mcp-tool-map.md`
- An empty tool result is not a pass. "Checked, clean" and "could not check" are
  different report lines
