---
name: meta-ads-setup-check
description: >
  Fast pre-flight on a Meta Ads account — delivery-blocking errors and dataset
  (Pixel/CAPI) health only. Answers "is anything broken right now?" in a couple
  of minutes, not "is the account well run". Checks disapprovals and hard
  delivery blocks, then per-event Event Match Quality, match-key coverage, and
  browser-vs-server event volumes. Activate when the user says "setup check",
  "is anything broken", "pre-flight", "pixel health", "EMQ check", "CAPI check",
  "any errors on Meta", or asks for a quick status before a deeper analysis.
---

# Meta Ads Setup Check

Two questions, nothing else:

1. **Is anything blocked from delivering?**
2. **Is the signal reaching Meta intact?**

This is deliberately narrow. It does not score structure, creative, audience or
performance — that is `meta-ads-deep-audit`. It does not explain a change —
that is `meta-ads-anomaly-diagnostic`. Run it first: both of those produce
fiction if the answer here is no.

**Scope note.** Catalog, feed and dynamic-ads diagnostics are out of scope by
design. If an account later needs them, that is a separate skill, not an
extension of this one.

## Standalone by design

This skill has **no dependency on `meta-ads-framework`** and carries no
diagnostic engine. That is deliberate: it is the skill you run when something
is broken, and it must still work when the rest of the pack is not loaded.

Everything it needs is below. Where the framework *is* loaded, its
`meta-mcp-tool-map.md` is canonical and wins on any disagreement — this section
is a deliberate subset, not a second opinion.

### Call conventions

1. **`ad_account_id`, not `client_id`.** Numeric, no `act_` prefix. Resolve via
   `get_client_context` first. No ad account on file → stop; never guess an ID.
2. **`client_conversation_id` on every `meta-mcp` call.** One 20-character
   random alphanumeric ID, generated on the first call and reused verbatim on
   every subsequent one, including parallel fetches.
3. **No date parameters.** Errors are current-state; dataset stats use the
   tool's own lookback, capped at 28 days. Do not pass `date_preset`,
   `date_from` or `date_to`.
4. **Some `meta-mcp` tools are connector-gated.** In a fresh session they may
   need the operator to select the connector. A gate is a prompt, not a data
   absence.

### The rule that matters most here

**An empty tool result is not a pass.** Both servers fail silently-empty and it
always flatters the account. "Checked, clean" and "could not check" are
different lines in the output, every time.

Read `meta_ads.dataset_id` from `get_client_context`. Absent means dataset
health is reported as unavailable, not hunted for.

## Required Inputs

- `client_id` — resolved via `list_clients`

Resolve `client_id` → `ad_account_id` and `dataset_id` via `get_client_context`
before any `meta-mcp` call. If the registry holds no ad account, stop and say
so. If it holds no dataset ID, run part 1 and report part 2 as unavailable —
do not go hunting for a dataset by guessing.

No date range input. Errors are current-state; dataset stats use the tool's own
lookback, capped at 28 days.

## Part 1 — Delivery blocks

`ads_get_errors` with the ad account ID, which returns hard errors for every
child entity. These are stop-the-line issues: the entity is not underperforming,
it is not running.

Report per entity: entity type, name, the error, and whether that entity was
carrying material spend before the block.

**What this tool does not cover**, and must be stated as not covered rather than
silently implied clean:

- Disabled or restricted ad accounts (account-level, not entity-level)
- Ad rejections under appeal
- Pacing, optimisation or performance problems of any kind

An empty result means no entity-level hard errors were returned. It does not
mean the account is healthy.

## Part 2 — Dataset health

Three calls, in order:

1. `ads_get_datasets` — confirm the dataset exists and is attached to the
   account. If the registry's `dataset_id` does not appear here, that mismatch
   is the finding; stop and report it.
2. `ads_get_dataset_quality` — per-event Event Match Quality and match-key
   feedback.
3. `ads_get_dataset_stats` — event volumes, and the browser-vs-server split.

### EMQ

Read `event_match_quality.composite_score` (0–10) **per event**. An
account-level "EMQ" does not exist and must never be reported as if it did.

| Score | Grade | Action |
|---|---|---|
| 8.0–10.0 | GREAT | Maintain |
| 6.0–7.9 | GOOD | Add more customer_information parameters |
| 4.0–5.9 | OK | Implement CAPI, improve data quality |
| < 4.0 | POOR | Critical — CAPI + Enhanced Matching required |

Always report `match_key_feedback` alongside the score. The score says there is
a problem; the feedback says which key (`email`, `ip_address`, `user_agent`,
`fbc`, `fbp`, phone, name, location) is missing and therefore what to fix. A
score without the feedback is not actionable.

Events with no `event_match_quality` block — typically `PageView` — have no
score. Report them as **not applicable**, never as zero.

Priority order for parameters: `em`, `ph`, `fn`, `ln`, `ct`, `st`, `zp`,
`external_id`.

### Browser vs server

For the account's primary conversion event:

1. Call `ads_get_dataset_stats` with `aggregation: "event_source"`.
2. Re-call with `event_source: "SERVER_ONLY"` and `event_name: "<primary
   event>"`.

A server share near zero means **no deduplication is possible**, and every
browser-side loss — consent-manager block, ad blocker, ITP — is unrecoverable.
That is the single highest-value finding this skill produces.

Two traps:

- A server event under a **different** `event_name` does not pair with the
  browser event. Deduplication requires the same `event_name` **and** a shared
  `event_id`. Matching totals across two different names is not dedup.
- A server-only share near 100% is also a flag: it usually means browser events
  stopped firing, not that the CAPI implementation is excellent.

### Standing checks

- Offline Conversions API in use → **FAIL** (discontinued May 2025; migrate to
  CAPI)
- Consent state passed on every CAPI event → required under Meta's EU User
  Consent Policy
- Currency EUR and `value` present on monetary events

## Output

A Slack message. That is the whole deliverable — this skill does not write a
report file.

Draft it and present it for approval. **Do not send it.** Use
`slack_send_message_draft`, or present the text in chat for the operator to
paste. Never call `send_slack_message` or `slack_send_message` without the
operator approving that specific message in that turn.

```
*Meta setup check*

:red_circle: Blocks: <n entities blocked, worst one named — or "none">
:large_blue_circle: Dataset <name>
   <event>  EMQ <n.n> (<grade>)  ·  browser/server <x%>/<y%>
   <event>  EMQ <n.n> (<grade>)  ·  browser/server <x%>/<y%>

Fix first: <the single highest-value action>
Not checked: <account-level restrictions, appeals, performance — plus anything that failed to return>
```

Keep it under 12 lines. If everything is clean, say so in two lines and stop —
do not manufacture findings to justify the run.

## Hard Rules

- **An empty result is not a pass.** "Checked, clean" and "could not check" are
  different lines in the output, always.
- **Never report an account-level EMQ.** Per event or not at all.
- **Never infer EMQ** from creative metadata, CTR, or anything other than
  `ads_get_dataset_quality`.
- **Never call a write tool**, and never call `ads_activate_entity`. This skill
  is read-only in full.
- **Do not extend into scoring.** No grade, no 0–100, no severity weighting.
  If the operator wants a score, that is the deep audit.
- Catalog, feed, and dynamic-ads health are out of scope. Say so if asked
  rather than improvising a check.
