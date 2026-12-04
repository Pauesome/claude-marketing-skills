---
name: meta-ads-change-proposal
description: >
  Turn a Meta Ads finding into an executable, reviewed change proposal — the
  exact API call, its arguments, the expected effect, the verification step and
  the rollback. Classifies every change against the action boundary
  (autonomous / propose / escalate) and refuses the ones that are not the
  operator's to make here. Drafts, never executes. Activate when the user says
  "make the change", "apply that fix", "what would the API call be", "propose
  the change", "pause that ad", "adjust the budget", or asks to act on an audit
  or anomaly finding.
---

# Meta Ads Change Proposal

The terminus of the diagnostic skills. `meta-ads-deep-audit`,
`meta-ads-anomaly-diagnostic` and `meta-ads-frequency-recommendations` produce
findings; this skill turns a finding into something an operator can execute
without re-deriving it.

**It does not execute anything.** See the v1 restriction below. The deliverable
is a proposal precise enough to run verbatim, plus the evidence for why.

## Precondition — the framework

This skill applies the method in **`meta-ads-framework`**; it does not carry its
own copy. Load that skill first.

**If `meta-ads-framework` is not available, stop and say so.** The action
boundary is the whole point of this skill, and it lives there. Proposing changes
without it means proposing generic Meta best practice, which contradicts these
accounts in load-bearing ways.

### What to read there

- `paid-media-diagnostics.md` §8 — the action boundary. The single most
  important input to this skill
- `meta-mcp-tool-map.md` — call conventions, failure semantics, and the write
  posture
- `meta-diagnostics.md` — structure rules, learning phase, the driver map
- `creative-verdicts.md` — before proposing anything derived from a verdict
- `benchmarks-meta-spain.md` — the 20% scale convention and the operational
  kill rules

Framework rules 1, 2, 3, 6, 7, 8 and 10 all bind this skill. Rule 2 especially:
under ABO, any ad-set budget-size change is Escalate unless a monthly envelope
and split are pre-approved in the account's `budgets` config.

## Required Inputs

- `client_id` (required)
- The **finding** — either carried from a diagnostic skill in the same session,
  or stated by the operator. A proposal with no finding behind it is a guess
- `intent` (optional) — what the operator wants to achieve, if it is not obvious
  from the finding

Resolve `client_id` → `ad_account_id` via `get_client_context` before any
`meta-mcp` call. Read the `budgets` envelope in the same call — it decides
whether a budget change is Propose or Escalate, and its absence decides it too.

Fail fast on a missing finding. Never invent one to justify a change the
operator asked for; if they want a change with no diagnostic behind it, say that
plainly and propose it as operator-directed, labelled as such.

## Step 1 — re-verify the target before proposing

**A finding is a snapshot; the account has moved since.** Read the current state
of every entity the proposal touches with `ads_get_ad_entities` before writing
anything down.

Check, per entity:

- **Status.** An ad already paused needs no pause proposal
- **Learning phase.** Framework rule 7 — no kill, scale or diagnosis on an ad
  set in learning. Report status, propose nothing
- **Budget mode and current budget.** Never propose a delta against a number
  from the finding; propose against the number that is live now
- **Optimisation goal.** Decides what controls exist at all — a frequency cap
  is only settable on a REACH-goal ad set
- **Delivery-blocking errors** via `ads_get_errors`. Proposing an optimisation
  on a disapproved entity is proposing a change to something that is not running

If the live state contradicts the finding, **stop and report the drift.** Do not
silently re-target. The correct output is "this finding is stale, here is what
changed" — that is a complete and useful result.

## Step 2 — classify against the action boundary

Every proposed change gets exactly one class. This is not a formality; it
decides who is making the decision.

| Class | Meaning | Typical |
|---|---|---|
| **Autonomous** | Would be done then logged, once v1 lifts | Pause an ad failing the level test; report a status |
| **Propose** | Recommend with evidence, operator decides | Creative refresh, new angle, pausing on a soft signal |
| **Escalate** | The advertiser decides, full stop | Ad-set budget size under ABO, new ad set, structural change, anything touching monthly spend |

**When in doubt it is Escalate.** A change classed one rung too cautiously costs
a message; one rung too liberally spends someone else's money.

Never present an Escalate item as though the decision were yours. The phrasing
difference is the whole safeguard: "I recommend raising the budget to €X, your
call" is correct; "raising the budget to €X" is not.

## Step 3 — write the proposal

One block per change. Every field is mandatory; an incomplete proposal is not
executable and wastes the review.

```
CHANGE <n> — <one-line description>
Class:      <autonomous | propose | escalate>
Entity:     <type> <name> (<id>)
Because:    <the finding, in one line, with the evidence that supports it>

Tool:       <exact tool name>
Arguments:
  <exact key: value, one per line — real values, no placeholders>

Expected:   <what should change, and roughly by how much>
Verify:     <the exact read-back call and what to look for>
Rollback:   <the exact call that undoes this, with the current value recorded>
Risk:       <what could go wrong, or "resets learning" where it applies>
```

Rules for the block:

- **Real arguments, never placeholders.** `daily_budget: 4500` (cents), not
  `daily_budget: <new value>`. If a value cannot be determined, the proposal is
  not ready — say what is missing instead
- **Rollback records the current value**, read in Step 1. A rollback that says
  "set it back" without the number is not a rollback
- **Flag learning resets.** Edits to targeting, optimisation goal, budget or
  bid strategy can re-enter learning, which costs delivery stability for days.
  If a change resets learning, that belongs in `Risk`, not in a footnote

## Step 4 — verification contract

Every proposal carries its own verification, because `success: true` is not
proof the change landed.

- Read back with `ads_get_ad_entities` after execution
- In the read-back, `active_errors` **absent** means the edit hit the live
  object; **present** means it landed on an unpublished draft and the change is
  not live
- Confirm the field actually holds the new value — not that the call returned

And after any executed change, `write_client_log`. Otherwise the next session
starts from a state file that predates the change and will either redo the work
or contradict it. The log entry belongs in the proposal as a drafted line, ready
to file.

## What this skill will not propose

Refusals, not omissions. If the operator asks for one of these, say why.

- **Audience narrowing.** Under Andromeda, narrow definitions constrain
  retrieval and raise CPM. Where two ad sets overlap on audience, the remedy is
  merge, not exclusions
- **Merging function-split ad sets.** Testing and winner ad sets are supposed to
  share an audience — merging destroys the protected budget that stops
  winner-take-all delivery. Framework rule 1
- **Any change to an ad set in learning.** Framework rule 7
- **A frequency cap on a non-REACH ad set.** The control does not exist there;
  the proposal would send the operator hunting for a setting that is not in the
  interface
- **Killing on raw CPA.** The level axis owns kill/scale, and raw CPA has no
  volume gate. Framework rule 3
- **Killing a fatigued ad.** Fatigue is a replacement trigger — clone the angle
  with a fresh execution. Framework rule 6
- **A budget increase above the 20% convention in one step.** Cap at +20% per
  change, then wait before the next. This constrains *how* an approved change
  executes; it never authorises one

## Output

A proposal block per change, ordered Escalate → Propose → Autonomous so the
decisions the operator must make come first, plus a drafted Slack message.

Draft the message and present it for approval. **Do not send it.** Use
`slack_send_message_draft`, or present the text in chat. Never call
`send_slack_message` or `slack_send_message` without the operator approving that
specific message in that turn.

```
*Meta — proposed changes*
<n> escalate · <n> propose · <n> autonomous

:red_circle: Needs your call:
• <entity> — <change> — <why> — <expected effect>

:large_blue_circle: Recommended:
• <entity> — <change> — <why>

Ready to run: <n> calls prepared. Nothing executed.
Stale: <findings that no longer match live state, or "none">
```

The `Ready to run … Nothing executed` line is mandatory and never softened.
The reader must never be able to conclude that something has already happened.

## Hard Rules

- **Never execute a write. Never call `ads_activate_entity`.** Not after
  confirmation, not on request, not "just this once". v1 is draft-only, and the
  restriction is in the framework, not here — this skill cannot lift it
- **Never propose without re-verifying live state** (Step 1)
- **Never propose a delta against a stale number.** Read the live value first
- **Never merge several changes into one proposal block.** One change, one
  block, one rollback
- **Never omit the class.** An unclassified change is an unattributed decision
- **Never re-target silently when a finding is stale.** Report the drift
- **An empty or failed read is not a green light.** If Step 1 could not confirm
  live state, the proposal does not get written
