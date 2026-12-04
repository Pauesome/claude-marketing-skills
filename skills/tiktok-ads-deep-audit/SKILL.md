---
name: tiktok-ads-deep-audit
description: >
  Deep TikTok Ads audit for Spanish clients. Evaluates Pixel/Events API
  health, Spark Ads adoption, video hook strength, Smart Performance
  Campaigns, creative fatigue, account structure, and audience targeting.
  Activate when the user says "audit my TikTok Ads", "TikTok audit",
  "Spark Ads review", or references a Spanish TikTok client.
---

# TikTok Ads Deep Audit — Spain

Systematic check of a TikTok Ads account using MCP tools. Mirrors
`meta-ads-deep-audit` in structure so cross-platform audits read with the
same shape.

## Required Inputs

- `client_id` — resolved via `list_clients`
- `date_range_start` / `date_range_end` — default 30 days, min 14 days
- Fail fast on missing input.

## Client Brief

Read `clients/briefs/<client_id>.md`, plus `clients/state/<client_id>.md`
and the top 10 entries of `clients/logs/<client_id>.md` (per the
context-loading rule in `CLAUDE.md`).

Frame every finding by: business type (D2C / lead-gen / app), product
category, regulatory category (financial, healthcare, alcohol, gambling
all face restrictions on TikTok), and whether the client uses creators.

## TikTok Awareness Notes

- **Spark Ads (TT_USER / BC_AUTH_TT identity)** outperform polished brand
  videos in most Spanish D2C verticals. A creative mix < 40% Spark = miss.
- **2-second hold rate** (`video_watched_2s` / `impressions`) is the best
  hook signal. < 30% = creative refresh trigger.
- **Smart Performance Campaigns (SPC)** is TikTok's Advantage+ equivalent.
  Below 30% account spend on SPC for an evergreen e-commerce account is a
  finding.
- **Creative refresh cadence on TikTok ≈ 7–10 days** — half of Meta. The
  platform burns creatives faster.

## Data Collection (MCP Tools, parallel)

1. `get_tiktok_campaign_performance` — campaign × day baseline
2. `get_tiktok_ad_performance` — ad-level rows including video_watched_2s/6s
3. `get_tiktok_creative_metadata` — Spark Ads identity_type + display_name
4. `get_tiktok_auction_rankings` — engagement / conversion rankings +
   video_quality_score (0–10) per ad
5. `get_tiktok_anomaly_signal` — daily Z-score sweep across CTR / CPM /
   CPA / spend / conversions
6. `get_tiktok_dataset_quality` + `_stats` + `_errors` — Pixel + Events
   API health
7. `get_tiktok_hourly_performance` — only when dayparting is on the
   audit's check list

Optional joins:
- `get_hubspot_deals` — verify lead handoff if the client uses TikTok
  Lead Gen Forms
- `get_ga_events` — verify TikTok-sourced sessions hit conversion events

## Audit Categories & Weights

| Category | Weight |
|---|---|
| Pixel / Events API Health | 30% |
| Creative (Spark mix + Hook + Fatigue) | 30% |
| Account Structure | 20% |
| Audience & Targeting | 20% |

## Critical Checks (severity × 5.0)

- **TT-PX1** TikTok Pixel installed + firing on key pages (verify via GTM
  if the client uses GTM)
- **TT-PX2** Events API active — read `is_events_api_active` from
  `get_tiktok_dataset_quality`. False = critical (TikTok recommends both
  Pixel + Events API; the combo lifts captured events ~19%)
- **TT-PX3** Event Match Score ≥ 6.0 — read `event_match_score.score`.
  Below 4.0 = critical, 4–5.9 = warning, 6+ = pass
- **TT-PX4** Recurring CAPI errors zero — `get_tiktok_dataset_errors`
  returns nothing with count > 50 in the period
- **TT-CR1** Spark Ads share ≥ 40% of active ads (count rows with
  `is_spark_ad=true` from `get_tiktok_creative_metadata`)
- **TT-CR2** 2-second hold rate ≥ 30% on top-spend ads — compute from
  `get_tiktok_ad_performance.video_watched_2s / impressions`
- **TT-CR3** Auction-rankings: < 20% of spend on ads with
  `below_average_count >= 1` from `get_tiktok_auction_rankings`
- **TT-AN1** No `severe` anomaly flags from `get_tiktok_anomaly_signal`
  for the period

## Full Check List

### Pixel / Events API Health (30%)
- TT-PX5 All standard events configured (ViewContent, AddToCart,
  InitiateCheckout, CompletePayment, Lead)
- TT-PX6 Events API includes hashed user_data (email, phone, external_id)
- TT-PX7 Event deduplication: same event from Pixel + Events API has
  matching `event_id` — confirm via `get_tiktok_dataset_stats` showing
  similar counts per event from each source
- TT-PX8 Pixel fires with currency (EUR) and value parameters
- TT-PX9 CMP integration: TikTok respects EU consent (cookies + Events API)
- TT-PX10 No `INVALID_EVENT_TIME` errors > 10/day

### Creative — Spark + Hook + Fatigue (30%)
- TT-CR4 ≥ 5 active ads per ad group
- TT-CR5 Format mix: vertical 9:16 native, ≤ 60s, ≤ 15s preferred
- TT-CR6 Captions / on-screen text on every video
- TT-CR7 Hook within first 1 second (TikTok faster than Meta)
- TT-CR8 Creative refresh cadence ≤ 10 days on top-spend ad groups
- TT-CR9 Audio: trending sound or original music — not silent
- TT-CR10 No watermark from other platforms (Reels logo, Shorts logo) —
  TikTok deprioritizes
- TT-CR11 Smart Creative enabled where appropriate (TikTok auto-edit)

### Account Structure (20%)
- TT-ST1 Smart Performance Campaigns ≥ 30% of e-commerce spend
- TT-ST2 Campaign-budget vs ad-set-budget choice intentional
- TT-ST3 Budget per ad group ≥ 50× target CPA (TikTok needs more spend
  to exit learning than Meta)
- TT-ST4 Audience overlap < 30% across ad groups
- TT-ST5 Exclusion lists: purchasers excluded from prospecting
- TT-ST6 Campaign naming consistent

### Audience & Targeting (20%)
- TT-AU1 Prospecting frequency under control — TikTok < 5/week
- TT-AU2 Custom Audiences: pixel-based + customer file + engagement
- TT-AU3 Lookalike Audiences tested at multiple seeds (1%, 5%, 10%)
- TT-AU4 Targeting Expansion / Smart Audience tested
- TT-AU5 Interest + behavior targeting balanced
- TT-AU6 Location: Spain (and CCAA if relevant) — no wasted intl. spend
- TT-AU7 Restricted-category compliance (financial, healthcare, alcohol,
  gambling) — see `compliance-eu-spain.md`

## EMQ / Event Match Score Remediation

| Score (0–10) | Action |
|---|---|
| 8.0–10.0 | Maintain |
| 6.0–7.9 | Add Events API user_data parameters |
| 4.0–5.9 | Critical: deploy Events API |
| < 4.0 | Pixel-only setup, Events API missing — block growth |

## Spark Ads vs Polished — Decision Frame

- Spark Ads source content from real creators with their identity_id
  visible in `get_tiktok_creative_metadata`. They benefit from organic
  signal and creator audiences.
- Polished brand creatives (CUSTOMIZED_USER) sit in the "ad-shaped"
  bucket TikTok suppresses faster.
- For Spanish D2C the heuristic: 60% Spark / 40% polished. Skew further
  toward Spark for cosmetics, fashion, food, fitness; less for B2B SaaS.

## Output

Write to `./reports/<client_id>/<YYYY-MM-DD>-tiktok-audit/TIKTOK-ADS-REPORT.md`.

First non-empty line:

```
SCORE: <0-100>/100 GRADE: <A|B|C|D|F> CLIENT: <client_id> PLATFORM: tiktok_ads PERIOD: <start>..<end>
```

Sections:
1. Score breakdown
2. **Pixel + Events API health** — emq score, dedup gap, top errors
3. **Anomaly summary** — severe flags first
4. **Creative fatigue + Spark mix** — list low-2s-hold ads, polished
   skew, refresh-priority list
5. Per-check findings grouped by category
6. **Smart Performance Campaign adoption** assessment
7. Quick Wins

## Hard Rules

- All thresholds cite `benchmarks-spain.md`
- No US restricted-category handling — use EU rules from
  `compliance-eu-spain.md`
- Hook + 2s-hold detection requires actual video metrics, not assumptions
- Flag missing Events API as Critical (not warning)
- Spark Ads adoption is a positive signal; polished-only mix is a finding
