---
name: meta-ads-anomaly-diagnostic
description: >
  Diagnose a sudden Meta Ads performance change — lead drop, CPL spike, CPM
  shock, CTR collapse, spend surge. Produces a root-cause analysis with an
  evidence path, not a full audit. Distinguishes real performance problems from
  tracking breaks, attribution artefacts and Poisson noise. Activate when the
  user says "leads dropped", "CPL spiked", "Meta went wrong", "why did
  [metric] change", "performance issue on Meta", or reports a specific anomaly.
---

# Meta Ads Anomaly Diagnostic — Spain

Root-cause analysis for a specific performance change. Different workflow from
`meta-ads-deep-audit` — this skill **starts from a known problem** and asks
"what explains it?", while the audit asks "is anything wrong?".

## Precondition — the framework

This skill applies the method in **`meta-ads-framework`**; it does not carry its
own copy. Load that skill first and read the reference files it names.

**If `meta-ads-framework` is not available, stop and say so.** Do not proceed on
generic Meta best practice — it contradicts these accounts' rules in
load-bearing ways, and a confident wrong recommendation is worse than none.

Then call `get_client_context` (framework Step 0) and resolve `client_id` →
`ad_account_id` before any `meta-mcp` call.

### What to read there

- `meta-mcp-tool-map.md` — which server owns which job, and the call conventions. **Read before the first tool call**
- `paid-media-diagnostics.md` — the identity, the log decomposition, the gate order, the statistical gates. **This skill does not restate them**
- `meta-diagnostics.md` — Meta driver map, structure rules, dated platform facts
- `creative-verdicts.md` — read before citing any creative verdict. The trend axis compares two consecutive halves anchored on the last day in the series, so it detects **decay**, not a break — a sudden discontinuity is outside what it can see

Framework rules 3, 5, 7, 9 and 10 bind this skill directly. Rule 7 in
particular: an ad set in learning is not diagnosable, however clean the
decomposition looks.

## Required Inputs

- `client_id` (required)
- `metric` (required) — `leads`, `cpl`, `cpm`, `ctr`, `spend`, `impressions`,
  `lpv_rate`, `cvr`
- `direction` (required) — `up` or `down`
- `anomaly_window_start` / `anomaly_window_end` — default: last 7 days ending
  4 days back (see maturation gate below)
- `baseline_window_start` / `baseline_window_end` — default: prior 8 weeks,
  **never crossing 2026-03-01**

Fail fast on missing inputs. Never guess the metric or direction — without them
the diagnosis is generic.

## Data Collection

Both windows fetched side by side for every call. Use explicit
`date_from`/`date_to` on `meta-mcp` calls — the windows here rarely match a
`date_preset` enum value exactly, and a near-miss preset silently answers a
different question.

**From `mcp-paid-media`:**

1. `get_meta_campaign_performance` — campaign × day, both windows
2. `get_meta_ad_performance` — ad-level daily series with the funnel rungs
   (`link_clicks`, `landing_page_views`, `link_ctr`, `lpv_rate`, `hook_rate`,
   `hold_rate`, `frequency`)
3. `get_meta_change_history` — see Step 0
4. `get_meta_anomaly_signal` — rolling-baseline triage across the period
5. `get_creative_verdicts` — when the break localises to the attention rung.
   Corroboration only: a fatigue verdict cannot explain a sudden break, since
   decay is progressive by construction. If it fires on a sudden shape, the
   likely reading is that a decay was already underway and something else broke
   on top of it — report both, do not collapse them
6. `get_hubspot_funnel` or `get_hubspot_source_attribution` — the CRM
   cross-check in Step 2. Cheap and eliminates half the tree
7. `get_ga_channel_performance` (if GA4 configured) — discriminates the
   consent-vs-bounce hypothesis on the transit rung

**From `meta-mcp`:**

8. `ads_get_errors` — delivery-blocking errors on the account and its children.
   A disapproval, a rejected creative or a payment block explains a sudden drop
   outright and short-circuits the rest of the tree. Run it early
9. `ads_account_get_activity_logs` — corroborates the change log, and is the
   fallback when the primary log looks retention-truncated
10. `ads_get_ad_entities` — configuration on both sides of the break: budget,
    optimisation goal, attribution spec, targeting, status. Configuration
    diffs are the cause of most sudden discontinuities, and performance data
    alone cannot see them
11. `ads_insights_auction_ranking_benchmarks` — where the hypothesis is that
    Meta withdrew a quality discount

## Method

Apply the core reference. In summary:

1. Classify the shape — **sudden** or **drift**. This selects the method
   (core §4): sudden → isolate the highest broken rung and stop; drift →
   decompose additively and report every material contributor.
2. Clear gates 0 and 1 before anything else.
3. Compute the log decomposition **including the mix term**.
4. Apply the significance gate before reporting. Silence is a valid output.

---

# Worked examples

> **The two sections below are worked examples, not algorithms.**
>
> They record how one analyst reasons through two specific account situations —
> the shape of the enquiry, the order the questions arrive in, and which
> inferences are and are not valid. They are illustrative reference material to
> be adapted to what the account actually shows. They are **never** a script to
> execute step by step, and **never** a closed list of possible causes.
>
> Real incidents present shapes not covered here. What generalises is the
> identity and the decomposition in the core reference. These are two instances
> of applying it.

## Example A — a sudden drop in leads

**Step 0: change history.** Sudden discontinuities have authors. Pull the change
log, align edit timestamps against the break timestamp, and check whether the
site had a deploy. Highest-yield check that exists.

Also check: was **incremental attribution** toggled? It reports fewer
conversions by design and looks exactly like a lead drop. The flag is
`is_incremental_attribution_enabled` on the ad set — visible via
`ads_get_ad_entities`.

*Tooling: `get_meta_change_history` is primary — each event is tagged with the
driver-map nodes it can move, so filter with `driver_nodes` to the node that
broke, or with `learning_resets_only` when the break looks like a delivery
reset. Read `coverage.retention_boundary_suspected` before writing "nothing
changed": the activity log stops at an undocumented horizon and returns the same
empty page either way. `ads_account_get_activity_logs` is the second read when
that boundary is suspected.*

**Step 1: is the drop real?** Three artefacts manufacture phantom drops.

- *Attribution maturation* — recent days are always understated under a 7-day
  click window. Define the comparison window as ending 3–4 days back, never
  yesterday.
- *Poisson noise* — at low lead volumes, ordinary variance produces days that
  look like a 40% drop. Apply the same significance test used for kill/scale
  decisions to the anomaly detection step itself.
- *Attribution regime change* — a baseline spanning March 2026 mixes two
  definitions of a conversion. See the dated facts in the Meta layer.

**Step 2: reported or actual?** Check whether the CRM is still receiving leads.
CRM filling + Meta not reporting = tracking. Both dry = real. Thirty seconds,
eliminates half the tree. Apply the same 3–4 day maturation lag to the CRM side.

**Step 3: funnel-first isolation.** Find the *highest* rung that moved.
Everything below it is a symptom. Stop there.

| First rung that broke | Cause class | Typical causes |
|---|---|---|
| Spend | Delivery | caps, policy action, payment failure, schedule change, **delivery-blocking error** |
| Impressions | Auction | CPM shock, audience narrowed by an edit |
| Link clicks | Creative | disapproval, post-ID reset, placement mix shift |
| Landing page views | Site or consent | deploy, broken redirect, CMP change |
| Leads only | Form or tracking | split with the CRM check above |

`ads_get_errors` resolves the delivery row directly. If it returns a hard error
on an entity that was carrying material spend, that is the finding — do not
continue down the tree building a competing story.

A tracking break leaves spend, impressions, link clicks and page views
untouched — only conversions vanish.

> **Time-bound that claim.** It holds for roughly the first 24–72 hours. After
> that, a conversion-optimised campaign that has lost its signal degrades
> delivery too, because Meta has nothing left to optimise toward. A week-old
> tracking break looks like a delivery problem.

**Step 4: blast radius, for scope only.** Under ABO, correlated failure across
ad sets within a campaign is evidence of a shared cause at or above campaign
level. ABO rules out budget coupling — it does not rule out shared creative,
shared pixel event, or overlapping audience pool. Confirm the budget mode from
`ads_get_ad_entities` rather than assuming it.

**Fatigue vs auction:** fatigue and saturation produce *progressive* decay, so a
sudden break rules them out. This does **not** rule out CPM — auction shocks from
competitor entry or seasonality move within a day. Look at CPM rather than
excluding it by reasoning.

**Disapproval impact under ABO:** budget stays inside the ad set and
redistributes across surviving ads. Impact scales with the concentration ratio,
which should already be a standing metric — you knew the blast radius before the
disapproval happened.

## Example B — a sudden CPL rise

`CPL = spend ÷ leads`, so ask which side of the fraction moved first.

**Leads fell, spend held** → this is Example A. Route there, do not duplicate the
logic.

**Spend rose, leads held** → the genuine case-two branch. Under ABO spend cannot
run away on its own, so the cause is a discrete event: a budget was raised, a new
ad set launched inside the campaign, a bid/cost cap was raised or removed, a
schedule restriction lifted, or an ad set that had been underdelivering started
spending its full budget — often after exiting learning, or after an audience or
creative change opened delivery. All visible in change history or a
spend-by-ad-set breakdown. Under CBO, add one more: the campaign reallocated
between ad sets without any human edit at all.

Then split by where the money went.

*CPM rose, impressions flat or down* — the most common shape under ABO. Suspects
in order: audience narrowed by an edit; placement mix shifted out of
Reels/Audience Network into Feed; quality/engagement/conversion ranking dropped
and Meta's discount was withdrawn; competitor or seasonal demand; optimization
event changed or became rarer due to an upstream tracking issue.

*Impressions rose, CPM flat* — extra volume that did not convert. Descend one
rung: did link clicks rise proportionally?

- **No** → CTR decayed as delivery expanded into worse pockets of the audience.
  Typical after a budget increase forces Meta to buy inventory it was previously
  skipping.
- **Yes, but leads did not** → the incremental traffic is lower intent. Usually
  surfaces as an **LPV-rate** drop rather than a CVR drop, because cheap
  incremental impressions skew toward accidental taps on Audience Network and
  Reels.

---

## Output

Two tiers. The Slack message is the deliverable.

### Tier 1 — Slack message (default)

Draft it and present it for approval. **Do not send it.** Use
`slack_send_message_draft`, or present the text in chat. Never call
`send_slack_message` or `slack_send_message` without the operator approving that
specific message in that turn.

```
*Meta anomaly — <metric> <direction>*
Started <date>  ·  Confidence <high|medium|low>

Root cause: <one line, or "no significant change detected">
Evidence: <rung that broke> — <what cleared above it>

Δ breakdown: CPM <±x%> · CTR <±x%> · CVR <±x%> · mix <±x%>

Do now: <action>
Escalate: <action needing approval, or "none">
```

If the significance gate did not clear, the message is three lines saying so.
A null result is a complete report and must not be padded into a narrative.

### Tier 2 — full report

Only on request, or when the finding needs the full evidence path attached.
First non-empty line:

```
FINDING: <none|1-line root cause> METRIC: <metric> DIRECTION: <up|down> STARTED: <YYYY-MM-DD|unknown> CONFIDENCE: <high|medium|low>
```

Sections:

1. **Verdict or null** — if the significance gate did not clear, say so
   explicitly and stop.
2. **When it started** — date-stamped, accounting for the maturation lag.
3. **Evidence path** — which rungs were checked, which cleared, which broke.
4. **Decomposition table** — Δln contributions for CPM / CTR / CVR **plus the
   mix term**, summing to the CPL move.
5. **Competing hypotheses** — where two causes fit, both, with the single
   discriminating check named.
6. **Recommended actions**, split into autonomous vs escalate per core §8.

## Hard Rules

- Never diagnose without clearing gates 0 and 1 first.
- Never report a finding that failed the significance gate. Report the null.
- Never use all-clicks CTR. Link clicks only.
- Never score LPV rate for an ad whose destination is on-Meta — the transit
  stage does not exist there.
- Never compare across 2026-03-01 without flagging the attribution regime change.
- Never diagnose creative at campaign level or audience at ad level.
- Never restate a threshold owned by `get_creative_verdicts` — cite it.
- If a data fetch was incomplete, stop and say so. Truncated data flatters CPA.
- **Never call `ads_activate_entity`, and never execute a write.** Proposals
  only — see the write posture in `meta-mcp-tool-map.md`.
