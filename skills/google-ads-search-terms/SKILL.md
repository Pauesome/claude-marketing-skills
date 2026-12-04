---
name: "google-ads-search-terms"
description: "Weekly Google Ads search-term review: find terms to block (no relation to the business, or real spend with no CRM result) and converting terms worth adding as keywords, then propose them as numbered negatives/keywords for the operator's approval. Use for 'search terms review', 'negatives', 'what should we exclude on Google', 'wasted spend on search terms', or when the weekly search-terms task fires."
---

> **Running on the ops bot.** Load **`google-ads-framework`** first; if it isn't available, stop and say so. Tools are `mcp__paid_media__<name>`. English only.
> **Trial mode (until the operator lifts it here):** call `propose_google_ads_changes` with `dry_run: true` and deliver the result as your reply in the conversation. Post to Slack only when the operator asks in that conversation.

# Search-term review

## Step 0 — context
1. `get_client_context` → client, brand terms, last review in the log.
2. `get_google_ads_campaign_goals` → what each campaign bids on.
3. `get_dashboard` (`by: "none"`, last 28 days) → account cost per lead and per the client's KPI stage (framework §1). This sets the **target CPL** used below.

## Step 1 — the data
`get_google_ads_search_terms` for the **last 30 complete days**, `limit: 500`, `min_spend: 1`, and `conversion_action_names` = the actions that carry the client's CRM stages, so every term gets `selected_conversions`:
- **LeadGenCo:** `["Hubspot - Nuevo Contacto Web - 1", "Hubspot - Pre-Cualificado - 2", "Hubspot - Negociación en Proceso - 2", "Hubspot - Firma de Mandato - 3"]`
- Other clients: run once with `conversion_breakdown: true`, read `conversion_actions_seen`, and use the CRM-fed actions; if there are none, use the Conversions column and say so in the reply.

For a term that looks bad on 30 days, re-check it on **90 days** before proposing (a term that ever produced a CRM stage is protected).

## Step 2 — classify every term (two separate tests)

**A. No relation to the business** (judgement — read the client's offer in `get_client_context`):
jobs/employment, "gratis"/free, DIY/how-to with no buying intent, other products or services the client doesn't sell, wrong location, competitor names the operator hasn't asked to target, students/definitions/homework. Propose regardless of spend once a term has spent anything. Prefer **phrase** match on the offending word ("trabajo", "gratis") over exact match of the whole term, so the block covers the variants; use exact when the word alone would block good traffic.

**B. No performance** (rules only, no judgement):
- spend ≥ **3 × target CPL** in 30 days, **and**
- `selected_conversions = 0` and `conversions = 0`, **and**
- no CRM stage on 90 days.
→ **exact**-match negative of that term.

**Never propose as negative:**
- anything containing a client brand term (the tool refuses it anyway);
- a term with any selected conversion in 90 days;
- a term whose status is ADDED (it's a keyword — that's a keyword decision, raise it as a recommendation);
- terms that only failed test B on fewer than 10 clicks.

**C. Worth adding as a keyword:** status NONE, ≥ 2 selected conversions in 30 days, cost per selected conversion at or below target, **not a brand term**. Propose as **exact** in the ad group where it converted.

## Step 3 — propose
Group by campaign (negatives) and ad group (keywords): one item per campaign/ad group, at most 20 items, keywords per item ≤ 50. Each item's `reason` states the test and the numbers, e.g. *"No relation: job searches — 14 terms, €62 in 30d, 0 CRM"* or *"No performance: €71 (3.4× target CPL €21), 0 conversions in 90d"*.

Call `propose_google_ads_changes` (title "Search terms review", intro = window, target CPL and how many terms were reviewed). Read `rejected[]` and mention any refusal and its reason in one line.

## The reply (trial mode) / Slack message
The tool's numbered list is the message. Add at most three lines after it:
- terms you would block but that need the operator's judgement (ambiguous intent), as a short list;
- keyword decisions that aren't executable (match-type changes), as recommendations;
- what you couldn't check, one line.
