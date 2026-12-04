---
name: "ad-change-approvals"
description: "Carry out ad-account changes the operator has approved in a Slack proposal thread. Use whenever the operator replies in the thread of a proposal posted by the paid-media bot (Google Ads budget pacing, search-term negatives, account-review changes, GTM publishes and rollbacks) with an approval or a hold — 'ok', 'ok 1, 3', 'ok except 2', 'dale', 'no 2', 👍 — or asks 'apply it', 'go ahead with those', 'did it run?'."
---

> **Running on the ops bot.** Tools are `mcp__paid_media__<name>`. English only.

# Approvals → execution

1. Identify the **proposal**: the parent message of the thread the operator replied in (posted by the paid-media bot, title like *"Google Ads · daily budgets · LeadGenCo · Google Ads"*). You need its `ts` and the client (from the title or the channel → `get_client_context`).
2. Call the executor for that kind of proposal:
   - title starts with **"GTM ·"** → **`execute_approved_gtm_changes`** with `channel_id` and `proposal_ts`;
   - anything else (Google Ads) → **`execute_approved_changes`** with `client_id` and `proposal_ts`.

   In both cases, do not parse the operator's reply yourself and do not pass item numbers: the tool reads the thread, counts only the operator's replies, treats questions as non-decisions, and refuses stale or out-of-limit items.
3. Report back in one short reply in the same thread **only if the tool's own thread reply didn't cover it** (the tool posts ✅/⛔/❌ per item). Typical cases:
   - `waiting_for_approval: true` → the operator's message wasn't read as an approval (a question, or no "ok"). Ask: *"Apply which ones? Reply 'ok' or 'ok 1, 3'."*
   - An error (tool unreachable, Slack history scope missing) → say exactly what failed; never retry more than once.
4. If the operator asks a question in the thread before approving ("why −20% on 3?"), answer it from the proposal's reasons and the data; don't execute.

Never:
- execute because someone other than the operator said ok;
- re-propose or edit the items in the thread — a changed proposal is a new proposal;
- run an executor on a thread that isn't a proposal.
