---
name: "google-ads-account-review"
description: "The recurring Google Ads account audit for a client: walk the same evidence path every time (tracking, what each campaign bids on, CRM cost per stage by campaign, impression share, bidding fit, keywords and Quality Score, landing pages, time/device/location), then post numbered improvements — executable ones as a proposal for the operator's OK, the rest as recommendations. No creative work. Use for 'Google review', 'audit Google Ads for LeadGenCo', 'what should we improve on Google', or when the Google review task fires."
---

> **Running on the ops bot.** Load **`google-ads-framework`** first; if it isn't available, stop and say so. Tools are `mcp__paid_media__<name>`. English only.
> **Trial mode (until the operator lifts it here):** deliver the review as your reply in the conversation and call `propose_google_ads_changes` with `dry_run: true`. Post to Slack only when the operator asks in that conversation.

# Google Ads account review

The output is one message the operator can act on without opening Google Ads: findings that matter, each tied to a number, with a concrete change. Default window: last 28 complete days vs the 28 before.

## The evidence path (same order every run)

1. **Context** — `get_client_context` (offer, brand terms, last review and changes in the log). Don't re-propose something the operator held in the last 14 days unless the numbers moved.
2. **Tracking first** — `get_google_ads_conversion_actions` (dead or duplicated primary actions, wrong counting, Enhanced Conversions for Leads on/off) and `get_dashboard` `section: "reconciliation"` (Google conversions vs CRM leads from Google — the "Gap de conversión"). If the gap moved > 30% vs the prior window, tracking is the first finding and **no budget or bid proposal is made in this run** (the numbers can't be trusted).
3. **What each campaign bids on** — `get_google_ads_campaign_goals`. Flag a campaign bidding on an action that the CRM shows is weakly tied to the client's KPI stage (e.g. a form fill with a poor Pre-cualificado rate), or campaigns in the same funnel bidding on different goals.
4. **CRM results by campaign** — `get_dashboard` `by: "campaign"` (per campaign `series`) + `get_google_ads_campaign_performance` for spend. Cost per KPI stage per campaign vs the median (framework §1, §3). This is the spine of the review.
5. **Room to grow / waste** — `get_google_ads_impression_share`: share lost to **rank** on campaigns with good CRM cost is a finding (bids/targets/Quality Score); share lost to budget is NOT reported on its own (pacing owns budget).
6. **Bidding fit** — conversion volume per campaign vs strategy: Smart Bidding with < 30 conversions/month on its goal is starved (propose consolidation or a goal with more volume as a recommendation); a target CPA/ROAS far from actual CPA/ROAS (> 30% off) → executable `bid_target` move of ≤ 20% toward reality.
7. **Keywords** — `get_google_ads_keywords` (`min_impressions: 100`): Quality Score ≤ 4 on keywords with real spend (which component: CTR, ad relevance, landing page), keywords with spend ≥ 3× target CPL and no CRM stage in 90 days → pause (executable `status`). Broad match without Smart Bidding → recommendation.
8. **Landing pages** — `get_ga_landing_page` for the top Google landing pages: conversion rate drops, slow or broken pages. Recommendation only.
9. **When / where** — only if the volume supports it: `get_google_ads_hourly_performance` (use the dayparting thresholds; small buckets are noise). Recommendation only.

Search terms have their own skill (`google-ads-search-terms`); here, mention only if wasted spend on terms exceeds 15% of Search spend, and say "run the search-terms review".

## Output

```
*Google Ads review · <Client> · <date range>*
<1–2 lines: Google spend, CRM KPI count and cost per KPI vs prior window>

*Fix first* — tracking or goal problems (if any)
1. …

*Improvements*
2. <change> — <the number behind it> — <expected effect>
…

*Recommendations (by hand)* — structural, not executable here
• …

_Could not check: …_
```

- Numbered lines that map to executable items (budget only if the operator asks, `bid_target`, `status`, `negatives`, `keywords`) go into **one** `propose_google_ads_changes` call; use the same numbers in the message as the tool returns.
- Everything else is a recommendation: short, specific, with the number.
- A section with nothing in it is left out. No preamble, no closing paragraph.
- Never propose creatives or ad copy, never flag "limited by budget", never use the client's brand terms.
