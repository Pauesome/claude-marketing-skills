---
name: meta-ads-frequency-recommendations
description: >
  Analyse Meta Ads frequency (impressions per unique reach) and correlate with
  conversion rate to recommend frequency caps per campaign objective. Identifies
  where additional impressions stop driving conversions and start burning budget
  on overexposure. Complements meta-ads-deep-audit's creative fatigue findings
  with a concrete cap number. Activate when the user says "frequency cap",
  "audience saturation", "frequency too high", "overserving ads", "frequency
  recommendations", or asks how often the same person should see an ad.
---

# Meta Ads Frequency Recommendations — Spain

Frequency correlated with conversion rate, to recommend a cap per campaign
objective. Prospecting, Retargeting and Brand campaigns have different healthy
frequency curves.

## Precondition — the framework

This skill applies the method in **`meta-ads-framework`**; it does not carry its
own copy. Load that skill first and read the reference files it names.

**If `meta-ads-framework` is not available, stop and say so.** Do not proceed on
generic Meta best practice — it contradicts these accounts' rules in
load-bearing ways, and a confident wrong recommendation is worse than none.

Then call `get_client_context` (framework Step 0) and resolve `client_id` →
`ad_account_id` before any `meta-mcp` call.

### What to read there

- `meta-mcp-tool-map.md` — call conventions and failure semantics
- `paid-media-diagnostics.md` — statistical gates, baselines
- `meta-diagnostics.md` — the frequency composite, and what the API actually exposes
- `creative-verdicts.md` — what the trend axis claims, and why a per-ad fatigue verdict is not a frequency verdict
- `benchmarks-meta-spain.md` — the escalation floor

Framework rule 9 is the load-bearing one here: frequency is a window metric,
never a series. Rules 6 and 10 also bind.

## How frequency is read here

Frequency is the **primary** fatigue indicator, but it does not fire alone.
Report a finding only with the three-signal composite:

```
1. frequency elevated vs the ad set's OWN baseline    ← primary
2. link CTR declining over a two-week window          ← confirmation
3. distribution declining at flat budget              ← confirmation
```

Signal 3 is the Andromeda-suppression leg — impressions falling while budget is
unchanged means retrieval is losing, which is a creative-diversity problem, not
a bidding one.

**This composite is ad-set level.** The per-ad trend verdict from
`get_creative_verdicts` is CTR-based because it consumes a daily series and
frequency is invalid in that shape — not because the platform hides it. The two
are different findings from different evidence. Never present a per-ad verdict
as a frequency finding, or a frequency finding as a module verdict. See
`creative-verdicts.md`.

### How to actually get frequency

Frequency is available at **every level, ad included** — it is the same figure
Ads Manager shows. The constraint is shape, not access. Full mechanics in
`meta-diagnostics.md`; the operational rules:

- **One query per window.** `frequency = impressions / reach` is only valid for
  the range it was computed over. To compare a 7-day frequency against a
  trailing baseline, issue one query per window. Never sum or average daily
  reach or daily frequency — a daily increment returns near-1.0 values for
  everything and means nothing.
- **Never source frequency from an hourly query.** Reach and frequency return
  literally 0 alongside hourly breakdowns. A zero there is a schema artefact,
  not a measurement.
- **The saturation curve is not observable on an auction account.** The
  per-user `frequency_value` distribution is a Reach & Frequency (reserved
  buying) breakdown. On auction accounts the inflection point can only be
  inferred from window frequency against outcome, never measured.
- **A missing reach is unknown, not zero.** Breakdown queries beyond the
  13-month reach retention boundary, and any query that breaches the
  reach-specific throttle, return without reach — and therefore without
  frequency or CPP. Check for that explanation before reporting a campaign as
  having no frequency data.
- **Frequency is a declared cross-node driver** — it raises CPM *and* depresses
  CTR at once. Report it against both nodes rather than picking one.

Ad-level frequency is worth pulling when an ad set's frequency is elevated and
you need to know whether one creative is carrying the exposure. It costs a
window query per ad, so scope it to the ads that matter.

Levels read against the ad set's own trailing baseline (8–12 weeks), not an
industry benchmark. The fixed numbers in `benchmarks-meta-spain.md` survive only
as an escalation floor, not as a diagnosis.

## Required Inputs

- `client_id` (required)
- `date_range_start` / `date_range_end` — default last 60 days (need enough
  volume to see the frequency → conversion curve; shorter windows are noisy)
- `campaign_ids` (optional) — scope to specific campaigns

Resolve `client_id` → `ad_account_id` via `get_client_context` before any
`meta-mcp` call.

## Account context

From `get_client_context`:

- **Audience size** — small audiences saturate faster. Under 500k, expect higher
  baseline frequency and earlier saturation.
- **Creative refresh cadence** — weekly refresh raises frequency tolerance (the
  same person seeing different ads does not burn out). Monthly rotation means
  saturation hits sooner.
- **Objective mix** — Prospecting vs Retargeting vs Brand need different caps.
  Prefer the registry's classification; fall back to campaign-name inference
  only when it is absent, and say which you used.

## Data Collection

**From `mcp-paid-media`:**

1. `get_meta_campaign_performance` — impressions, reach, conversions, spend per
   campaign. Frequency derived as `impressions / reach`.
2. `get_meta_adset_performance` — ad-set level, where the real baseline lives.
   Campaign-level frequency averages across ad sets with different audiences and
   hides the saturated one.
3. `get_creative_verdicts` — the trend axis, for the creative-refresh branch.
   `insufficient` is not `healthy`; count it separately. The verdict is
   active-only and cumulative over its own window, which is not this skill's
   60-day window — state which window each figure came from.

**From `meta-mcp`:**

4. `ads_get_ad_entities` — configuration the performance data does not carry:
   `optimization_goal` (decides whether a cap is even possible — see below),
   `frequency_control_specs`, budget mode, `daily_budget` / `lifetime_budget`,
   and whether Advantage+ Audience is on.

   **Caveat on `frequency_control_specs`.** It is reported that this field is
   only returned for ad sets whose optimisation goal is REACH; on other goals a
   cap can exist and still not appear. This is community-reported, not
   confirmed in Meta's own docs, so treat an empty value as **unknown**, never
   as "no cap set". Say "no cap visible via API" in the output.

If reach is zero or missing, frequency cannot be computed — flag the campaign as
"frequency data unavailable" and skip it. Do not substitute an estimate.

## Classification by Objective

| Objective | Name patterns | Baseline healthy frequency (per 7 days) |
|---|---|---|
| **Prospecting** | "prospect", "broad", "awareness", "TOF", "top-of-funnel" | 1.5–2.5 |
| **Retargeting** | "retarget", "remarket", "RT", "warm", "website-visitors" | 3.0–5.0 |
| **Brand / Always-On** | "brand", "always-on", "evergreen" | 2.0–3.5 |
| **Unknown** | anything else | Treat as Prospecting baseline |

Starting points only — real recommendations come from the conversion-rate curve,
not from these.

## Frequency vs Conversion Rate Analysis

Per ad set (and rolled up per campaign for reporting):

1. Frequency = `impressions / reach` for the window
2. Conversion rate = `conversions / link_clicks` — link clicks, never all clicks
3. Compare against the entity's own prior 60-day window, and against sibling
   entities of the same objective class

Flag as **over-frequency** when all three hold:

- Frequency > 2× the objective baseline (prospecting at 5.0+, retargeting at
  10.0+)
- Conversion rate dropped ≥ 20% vs the previous period
- Spend ≥ €100 in the period

Flag as **healthy** when frequency sits within 1.5× baseline and conversion rate
is stable or growing.

Before flagging, apply the significance gate from the core reference. A 20% CVR
move on twelve conversions is noise.

## Recommendation Logic

### Frequency cap — check eligibility before recommending one

**A frequency cap is only settable on ad sets using the Reach performance
goal.** On an ad set optimising for conversions, leads, link clicks or
landing-page views, the control does not exist in Ads Manager and the
recommendation is unactionable. Read `optimization_goal` from
`ads_get_ad_entities` before this branch runs.

| Ad set optimisation goal | Cap available | Recommendation |
|---|---|---|
| REACH | yes | cap is on the table |
| anything else | no | route to creative refresh, audience expansion, or a structural change |

Sending an operator to hunt for a setting that is not there is the same failure
as recommending an unsupported schedule change. Do not do it.

Where a cap *is* available, for over-frequency entities:

- **Prospecting**: cap at 3 per 7 days
- **Retargeting**: cap at 5 per 7 days
- **Brand / Always-On**: cap at 4 per 7 days

State plainly that these are starting points, not derived values. The true
inflection point needs the per-user `frequency_value` distribution, which is a
Reach & Frequency reserved-buying breakdown and is unavailable on auction
accounts. Never present a cap as if it came from the curve.

Where the field shows an existing cap, do not recommend another. Where it is
empty, say "no cap visible via API" rather than "no cap set".

### Creative refresh (usually better than a cap)

If creative age > 28 days AND frequency is high, recommend refresh *before* a
cap — fresh creative extends the useful frequency range more effectively than
capping does. Corroborate with the trend axis from `get_creative_verdicts`, and
attribute it as a CTR-decay verdict rather than folding it into the frequency
narrative.

### Audience expansion

If a Prospecting entity hits 5+ frequency on a small audience (< 500k) with
positive conversions, recommend **expansion**, not a cap. More people to show it
to, not fewer impressions to the same people. Consistent with the standing rule
against narrowing audiences under Andromeda.

## Savings Estimate

```
wasted_spend_estimate = impressions_above_baseline_freq × cpm / 1000
```

Approximate, and label it as such. If current frequency is 5 and the cap is 3,
roughly 40% of impressions sit above the cap. Scale to a monthly figure and show
the arithmetic — an unexplained euro figure invites more trust than it deserves.

## Output

A Slack message by default.

Draft it and present it for approval. **Do not send it.** Use
`slack_send_message_draft`, or present the text in chat. Never call
`send_slack_message` or `slack_send_message` without the operator approving that
specific message in that turn.

```
*Meta frequency — <period>*
<n> entities over-frequency  ·  est. €<n>/mo in overexposure

<entity> — freq <n.n> (baseline <n.n>) · CVR <±x%> → <cap | refresh | expand>
<entity> — freq <n.n> (baseline <n.n>) · CVR <±x%> → <cap | refresh | expand>

Caveat: window frequency, not the per-user curve (unavailable on auction). Directional.
Not checked: <anything that failed to return, or "nothing">
```

If nothing clears the gates, say so in two lines. A quiet account is a valid
result.

### Full report (on request)

```
SCORE: <0-100>/100 GRADE: <A|B|C|D|F> PLATFORM: meta_ads PERIOD: <start>..<end> OVER_FREQ_CAMPAIGNS: <count>
```

1. **Summary** — count, estimated wasted spend, recommended actions
2. **Per-entity analysis** — objective, current frequency, own baseline,
   CVR trend, recommendation, existing cap if any
3. **Healthy entities** — brief list, informational
4. **Methodology caveats** — that this uses aggregate frequency
   (`impressions / reach`) and cannot isolate the exact inflection point
5. **Coverage gaps** — entities skipped for missing reach, and why

## Hard Rules

- **Never recommend a cap on an entity with < €100 spend in the period** — not
  enough signal.
- **Never recommend a cap on an ad set that cannot take one.** Only REACH-goal
  ad sets can be capped. Check `optimization_goal` first, every time.
- **Never report "no cap set" from an empty `frequency_control_specs`.** The
  field may be withheld. "No cap visible via API" is the honest phrasing.
- **Always prefer creative refresh over a cap on young entities** (< 14 days) —
  low frequency is expected in learning phase; the real issue arrives in 3–4
  weeks.
- **Never cap an entity that is actively scaling** (spend trend up, CPA stable)
  — caps constrain reach and can abort the scaling run.
- **Audience size and frequency together** drive the recommendation. High
  frequency on a small audience is expansion, not a cap.
- **Never sum daily reach or daily frequency** to derive a window figure. One
  query per window, always.
- **Never source frequency from an hourly query** — it returns 0 by design.
- **Never treat a missing reach as zero.** Check the retention boundary and the
  reach throttle first.
- **Link clicks only** in the conversion-rate denominator.
- **Caveat the precision.** Aggregate frequency is directionally useful, not
  surgically precise, and the output must say so.
- **Never call `ads_activate_entity`, and never execute a write.** Proposals
  only — see the write posture in `meta-mcp-tool-map.md`.
