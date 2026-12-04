---
name: "google-ads-budget-pacing"
description: "Explain or adjust the daily Google Ads budget pacing for a client: the monthly envelope, how today's budget proposal was calculated, why a campaign went up or down, or what changes when the monthly budget changes. Use for 'why did pacing cut X', 'how much is left this month on Google', 'change the Google budget for LeadGenCo to €12k', 'run the pacing now'."
---

> **Running on the ops bot.** Load **`google-ads-framework`** first. Tools are `mcp__paid_media__<name>`. English only.

# Daily budget pacing

**What runs by itself:** every morning, after the dashboard rebuild, the server job `google-pacing@<client>` posts *"Google Ads · daily budgets"* to the client's approvals channel. It computes:
1. **Pace**: (monthly Google budget − spent this month) ÷ days left including today, aimed 2% under (Google can spend up to 2× a daily budget on a given day).
2. **Judge**: each campaign's cost per KPI stage over 28 days, from the dashboard snapshot (LeadGenCo Cualificado → Pre-cualificado; SaaSCo Demo; Habitación lead), against the median of campaigns judged on the same stage. Fewer than 5 events = keeps its share.
3. **Tilt**: cheaper than median → up to +20%; dearer → down to −20%; €X spent with zero results → −20%. No increase for a campaign spending < 85% of its budget over 7 days.
4. **Fit**: scale so the total matches the pace, every move capped at ±20% (`changes.max_budget_change_pct`). Moves under 5% aren't proposed. Shared budgets and excluded patterns are left alone.

The operator approves in the thread; **`ad-change-approvals`** carries it out.

## Answering questions
- Read the proposal message: every line carries its reason with the numbers.
- For more detail, `get_dashboard` (`by: "campaign"`, `series` = the campaign name, 28 days) gives the CRM side; `get_google_ads_campaign_performance` the spend side.
- "How much is left": monthly − month-to-date (the proposal's first line).

## Changing the monthly budget
The envelope lives in the client file (`budgets.google_ads.monthly`) until the budget screen exists. You can't edit it: tell the operator the exact value to set and that the next morning's proposal will use it. Mid-month changes re-pace from that day; nothing is back-filled.

## Never
- Propose budget moves outside the daily job unless the operator asks; if they do, use `propose_google_ads_changes` with `budget` items and the same reasoning shape.
- Flag "limited by budget" as a finding on its own.
