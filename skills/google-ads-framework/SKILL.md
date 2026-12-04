---
name: "google-ads-framework"
description: "The rules every Google Ads analysis, proposal or change follows on the operator's accounts: what success means (the CRM, not Google's column), what a campaign really bids on, the data minimums, the action boundary and the only way a change reaches an account. Load it BEFORE analysing a Google Ads account, reviewing search terms, proposing budgets or answering 'what should we change on Google'. Generic Google Ads best practice contradicts these accounts in several places; this skill wins."
---

> **Running on the ops bot.** Paid-media tools are `mcp__paid_media__<name>`. Dates are Europe/Madrid; "last 28 days" = the 28 complete days before today. English only. Campaign, ad group and keyword names stay exactly as Google spells them.

# Google Ads framework

## 1. Success is measured in the CRM

- The judge of a campaign is the **client's CRM stage**, read from the dashboard (`get_dashboard`, which reads the same stored snapshot the dashboard shows). Per client:
  - **LeadGenCo**: *Cualificado* (dashboard slot `cuali`); when a campaign has fewer than 5 in the window, *Pre-cualificado* (`precali`). Leads are a third fallback only for reading volume, never for cutting.
  - **SaaSCo**: *Demo* = First Deal Create Date (slot `cuali` on SaaSCo).
  - **Habitación**: *lead* (`leads`) — there is no qualified field yet.
- Google's **Conversions** column is what the campaign *bids on*, not what the business values. Use it to understand bidding behaviour; never to declare a campaign good or bad when the CRM says otherwise. When they disagree, the CRM wins and the disagreement is a finding.
- Facebook/Meta lead counts in HubSpot are not reliable (the operator). They don't enter Google judgements at all.

## 2. Know what each campaign bids on — before saying anything about it

Call **`get_google_ads_campaign_goals`** first. A campaign can use a *campaign-specific goal* (e.g. LeadGenCo's "Qualified leads" = *Hubspot - Nuevo Contacto Web - 1*) that overrides the account defaults. The account-level flags in `get_google_ads_conversion_actions` (`primary_for_goal`, `include_in_conversions_metric`) are NOT the answer on their own — reading only those once produced the wrong claim that no campaign bid on HubSpot data.

## 3. Data minimums (statistical hygiene)

- Judge a campaign's cost per KPI only with **≥ 5 KPI events** in the window (default 28 days). Below that: "too little data", keep it as is.
- A cost per KPI is compared with the **median of campaigns judged on the same stage**, never across stages.
- The last 7–10 days understate later stages (they mature). Say so when it matters; don't cut on a young window.
- Partial days (today) never enter a comparison.
- Don't propose changes to a campaign that changed bid strategy, goal or budget by > 20% in the last 7 days (learning). Earlier proposals and their results are in the client log (`get_client_context`); if you can't tell, say so in the proposal line.

## 4. Action boundary

| Change | Path |
|---|---|
| Daily budget ±≤20% (own budget, not shared) | Proposal → the operator's OK in Slack → executor |
| Target CPA / ROAS ±≤20% (campaign's own strategy) | Proposal → OK → executor |
| Negative keywords (campaign or shared list) | Proposal → OK → executor |
| Add converting search terms as keywords (never the client's brand) | Proposal → OK → executor |
| Pause / resume keyword, ad or ad group | Proposal → OK → executor |
| Anything else: new campaigns, bid-strategy type, conversion goals or actions, PMax asset groups, locations, audiences, match-type migration, ad copy | **Recommendation only** — written in the message for the operator to do by hand. Never forced into an executable item. |

The limits are enforced in code (`propose_google_ads_changes` refuses items outside them); don't try to get round a refusal — report it.

## 5. The only write path

1. `propose_google_ads_changes` — checks every item against the live account and validates it with Google, then posts the numbered items to the client's **approvals channel** (`channels.approvals`; or returns them with `dry_run: true`). Nothing changes.
2. The operator replies in the thread: `ok`, `ok 1, 3`, `ok except 2`, `no 2`.
3. `execute_approved_changes` with that proposal's `ts` — reads the thread itself, only the operator's replies count, re-checks each item, applies, reads back, replies in the thread, writes the client log.

You never decide that something was approved. If the operator approves in another place (a DM, another thread), ask them to reply in the proposal's thread.

## 6. Where things go in Slack

`get_client_context` → `channels`: **daily** (digest, anomalies, summaries — what happened), **approvals** (every proposal, every platform, one thread each), **studio** (creative, landings). Findings that need no decision go to daily; anything the operator must approve goes to approvals. Never post a proposal to the daily channel.

## 7. Things never proposed

- The client's own **brand terms** as negatives or as new keywords (`brand_terms` in the client file; the tool also refuses them).
- Budget-limited campaigns as a finding by themselves (the operator: not useful). Budget only moves through the daily pacing.
- Creative work (new ads, assets): out of scope for Google reviews.
- Auto-applied recommendations: not in use; ignore unless the operator asks.

## 8. Search terms vs PMax

`get_google_ads_search_terms` covers Search (and Search-like) campaigns. Performance Max search terms are not in that report; don't infer PMax term quality from it. Campaign-level negatives can be proposed for PMax campaigns if the operator asks; the validation tells whether Google accepts them.
