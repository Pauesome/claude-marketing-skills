# Paid-Media Diagnostics — core reference

Platform-agnostic diagnostic engine for paid-media analysis. Every rule here
holds on any auction-based ad platform.

Platform-specific driver lists, thresholds and structural vocabulary live in a
**layer file** that cites this one:

- `meta-diagnostics.md` — Meta Ads

**Read this file before any diagnosis.** Skills do not restate its logic; they
point at it and apply it at their own level of the hierarchy.

> **Environment note (Claude Desktop port, v1).** This file was written for a
> repository where verdict thresholds lived in TypeScript modules
> (`creative-scaling.ts`, `creative-fatigue.ts`). Those
> modules are not reachable here. Wherever this file says "cite the module",
> read that as: call `mcp-paid-media:get_creative_verdicts`, which owns the
> kill / hold / scale verdict and the fatigue trend in this environment. The
> rule is unchanged — never restate or recompute a threshold that a verdict
> source owns. See `meta-mcp-tool-map.md`.


## The one rule that keeps this file honest

> A reference file may describe a **decision**. It may never restate a
> **constant** that lives in code.

Every threshold used by an automated verdict is owned by exactly one module.
Prose that repeats a number drifts from the code that runs it — that is how the
same account ended up with five incompatible definitions of creative fatigue.
Cite the module, not the number.

---

## 1. The master identity

Every lead metric decomposes multiplicatively:

```
Leads = (Spend ÷ CPM × 1000) × CTR × CVR
CPL   = CPM ÷ (1000 × CTR × CVR)
```

**Spend does not appear in the CPL formula.** It scales volume; it touches
efficiency only indirectly, through frequency and auction pressure. Never treat
a budget change as a CPL lever.

Split CVR into its two measured stages, because the click→landing-page-view
leak runs 15–40% and is usually uninstrumented:

```
Leads = Impressions × CTR × (LPV ÷ clicks) × (leads ÷ LPV)
```

### CTR means link clicks. Always.

The platform's default click metric counts reactions, comments, shares, profile
taps and image expansions — clicks that were never destined for the site. Using
it inflates CTR and manufactures a phantom transit leak.

| Use | Metric |
|---|---|
| Diagnosis (every rung below) | **link clicks** |
| Reporting a headline engagement number | all clicks, labelled as such |

Measured on one lead-gen account at implementation time: all-clicks CTR 1.92% vs link-click CTR
1.60% — a 1.20× inflation. Meta itself narrowed click-through attribution to link
clicks in March 2026, so the diagnostic click and the attributed click now agree.

### When the transit stage does not exist

If the ad's destination is on-platform (an Instant Form, a lead form, an in-app
destination), there is no outbound click and no landing page view **by
construction**. LPV rate is undefined, not 0%. Scoring it as a 100% leak is a
false finding. Detect the destination type before evaluating the transit rung.

---

## 2. Log decomposition — the routing engine

The identity is multiplicative, so logs make it additive:

```
Δln(CPL) = Δln(CPM) − Δln(CTR) − Δln(CVR)
```

Contributions sum exactly to the CPL move. Compute the ratios per period, rank
the contributions, enter the branch belonging to the largest.

**The decision trees are the explanation layer, not the search algorithm.**

### Three things this cannot do

**It has no causality.** It tells you which factor moved, never why. A single
underlying cause (an audience edit) moves CPM, CTR and CVR at once, and the
decomposition will split the blame across all three branches. Reading three
branches as three problems is the most common misuse.

**It is blind to mix shift.** Exact only for the population it was computed
over. If spend reallocates between ad sets, every ad set's CPM can fall while
the aggregate CPM rises. The decomposition reports "CPM +18%" with total
confidence and no hint that it is *reallocation*, not *price*.

> **Always compute the mix term.** Recompute the period's CPM holding the prior
> period's spend shares fixed. The difference between that and the actual is the
> mix contribution. Report it as a fourth term. Without it, the "no residual"
> property is doing rhetorical work it has not earned.

**It is undefined at zero and noisy near it.** `ln(0)` has no value, and at low
conversion counts the decomposition attributes noise with the same precision it
attributes signal. Decompose only *after* the aggregate move clears the
significance gate (§7).

---

## 3. Driver map — node skeleton

Five nodes. A driver routes to exactly **one** node for search purposes.

| Node | Failure mode |
|---|---|
| **Spend** | underdelivery — budget is not being spent |
| **CPM** | the price of attention rose |
| **CTR** | the creative stopped earning the click |
| **LPV rate** | the click did not survive the handoff |
| **CVR** | the page did not convert the visit |

Platform layers fill in the drivers under each node.

### Cross-node drivers — declared, not forced

Some drivers genuinely act on more than one node. Forcing them into one silently
drops half their effect. These are declared explicitly and must be reported as
acting on every node they touch:

- **Frequency / saturation** — raises CPM *and* depresses CTR simultaneously
- **Audience change** — moves CPM, CTR and CVR at once
- **Optimization-event rarity** — raises CPM and degrades CVR
- **Quality/relevance rankings** — priced into CPM, but partly derived from
  post-click behaviour

### Outside the tree entirely

- **Measurement** — pixel, server-side events, deduplication, match quality,
  attribution window. If broken, every number above is fiction. This is gate 0.
- **Lead quality** — lead → contactable → MQL → SQL → sale. CPL optimisation
  degrades it by default (§6).

---

## 4. Gate order

```
0. Trust      — is the measurement layer intact?
1. Delivery   — is budget actually spending?
2. Price      — CPM vs the account's own baseline
3. Attention  — link CTR, frequency, ranking diagnostics
4. Transit    — link click → landing page view
5. Persuasion — landing page view → lead
6. Value      — lead quality and CAC
```

**Gates 0 and 1 are hard stops in every mode.** Broken measurement or stalled
delivery makes everything downstream meaningless.

### Gates 2–6 behave differently depending on the shape of the problem

This is the resolution of an otherwise real contradiction — "stop at the highest
broken rung" and "report every contributor" are opposite instructions, and each
is correct for a different shape:

| Shape | Method |
|---|---|
| **Sudden discontinuity** | Funnel-first isolation. Find the *highest* rung that moved; everything below is a symptom. Stop there. Discontinuities have one author. |
| **Gradual drift** | Additive decomposition. Report every contributor above the materiality threshold. Drift has many causes and they coexist. |

Classify the shape before choosing the method. A break that resolves to a single
day is sudden; a trend that took three weeks is drift.

---

## 5. Hierarchy traversal

Traverse campaign → ad set → ad. But at each level, **once a deviation is
spotted, decompose it into CPM / CTR / CVR before descending.** Half the time
the cause is upstream and descending is wasted work.

### Concentration ratio — a standing metric, not an after-the-fact check

What share of an ad set's leads sits in a single ad. High concentration means one
disapproval produces a sudden, total drop, and you knew the blast radius in
advance.

```
shares = leads_per_ad / leads_in_adset
top1   = max(shares)     ← the blast radius of one disapproval
hhi    = Σ shares²       ← whole-distribution concentration
```

Report both. `top1` is what you act on. `hhi` catches the case two ads hold 45%
each — `top1` looks acceptable, the ad set is still fragile.

Read against the ad set's own trailing baseline, not a fixed benchmark. Keep one
hard escalation floor at `top1 ≥ 0.5` — that is a structural fragility
statement, not a performance judgement.

**Known lower bound.** This counts ad IDs. Platforms that cluster similar
creatives into a shared retrieval unit charge delivery against the *cluster*, so
four colour-swaps of one concept are one unit, not four. Ad-ID concentration
therefore *understates* true concentration. Record the caveat with the number.

### Trajectory, not just level

| Pattern | Diagnosis | Action |
|---|---|---|
| CPL drifting €5 → €7 | a fatigued concept | refresh the execution, keep the angle |
| CPL flat at €7 | a concept that never worked | kill the angle |

Same level, opposite decisions.

### The counterfactual caveat on kills

Removing a weak creative does **not** move the ad set to the average of what
remains. Spend reallocates and the auction re-prices.

The question is never "is this worse than average?" It is **"is this worse than
the marginal alternative use of that spend?"** If the winner is already
frequency-saturated, killing the weak asset just pushes more spend into a
fatigued one and CPL gets worse.

Where the platform clusters creatives into shared retrieval units, this sharpens
further: killing an ad inside a saturated cluster frees no capacity at all.

---

## 6. Creative verdicts — two orthogonal axes

Fatigue and failure are different questions and must never be collapsed into one
verdict.

| Axis | Question | Owner | Output |
|---|---|---|---|
| **Level** | Is CPA distinguishable from target at this spend? | `get_creative_verdicts` (level axis) | KILL / WAIT / SCALE |
| **Trend** | Is a currently-acceptable ad decaying? | `get_creative_verdicts` (trend axis) | healthy / watch / fatigued |

**Those two modules are the sole authority for their thresholds.** No skill,
agent or reference file restates them.

The level axis is an exact Poisson test: `λ = spend / target_cpa`, kill boundary
where `P(X ≤ n | λ) = α`, scale boundary where `P(X ≥ n | λ) = α`. When spend is
too low for any kill boundary to exist, the ad **cannot** be killed — the model
refuses to judge on insufficient evidence, which is the desired behaviour.

### The action table

| | healthy | fatigued |
|---|---|---|
| **SCALE** | raise budget | **clone the angle, fresh execution** — highest-value brief slot |
| **WAIT** | leave alone, needs volume | leave alone — decline is noise at this N |
| **KILL** | pause | pause |

Fatigue is a **replacement** trigger, never a kill trigger.

---

## 7. Statistical hygiene

**Build a baseline before calling anything an anomaly.** Rolling trailing window
(8–12 weeks) per account and per campaign, holding median and dispersion for
CPM, CTR, LPV rate, CVR and CPL. "Anomaly" means outside that dispersion — not
"different from yesterday", and not "different from an industry benchmark".

**Normalise for day of week.** Lead volume and CPM both carry weekly
seasonality. Compare same-weekday or 7-day rolling. Never yesterday vs the day
before.

**Decompose per campaign, not only at account level.** Offsetting moves cancel:
one campaign's CPM rising while another's falls leaves the account flat while
both need attention. Aggregate last, never first.

**Learning phase suppresses conclusions.** No kill, scale or diagnosis on an ad
set in learning — delivery is unstable by design. Report status, take no action.

> **Exception — permanent Learning Limited.** An ad set that can never reach the
> platform's exit threshold at its current budget and CPA is not "still
> learning"; the configuration is mathematically impossible. That escalates as a
> **config error**, not a wait.

**Do not stop at the largest contributor** (drift mode — see §4). Causes coexist.

**Correct for multiple comparisons.** Testing 5 metrics × N campaigns × N ad sets
daily produces spurious findings every run even with a correct per-test gate.
Use a strict hierarchical gate: **never test a child unless its parent cleared.**
This is what makes §5's traverse-then-descend binding rather than stylistic.

**Silence is a valid output.** An agent that finds something every day is
miscalibrated. Default to "no finding" unless the gate clears, and report the
null explicitly so the run is known to have happened.

**Data completeness gates everything.** A truncated result set understates spend
and flatters CPA, silently and without erroring. Never analyse a partial fetch —
a fetch that cannot complete must throw, not truncate.

**Watch for regime changes in the baseline window.** When a platform redefines a
metric, baselines spanning the change mix two definitions and manufacture a
phantom move. Platform layers record their own known regime-change dates.

---

## 8. Autonomous action boundary

The partition is **not** which metrics the agent can see. It is **which actions
change the lead population.**

**Autonomous (population-preserving)** — audience and angle fixed, so CPL is a
fair comparator:

- Kill, keep or scale creatives *within an existing concept*
- Promote a tested asset from a testing ad set into a winner ad set
- Pause an asset failing the level test above the minimum spend threshold

**Escalate (population-changing)** — CPL will look *better* while quality
degrades, so the optimisation metric actively misleads:

- Any audience change, including automated-audience toggles
- Widening geo, age or any targeting dimension
- Any new offer angle or new concept
- Changing an ad set's budget
- Anything that blurs targeting between segmented campaigns
- Any case where the significance gate did not clear

> **Budget carve-out.** "Scale a creative" and "change a budget" overlap. The
> boundary: reallocating *within* an ad set's fixed budget is autonomous;
> changing the *size* of an ad set's budget is an escalation. Platform layers
> state how this maps to their budget model.

### Quality is a monitor, not a control input

Qualification happens well beyond the attribution window the agent optimises on,
so the agent optimises on lead **volume**. It must still compute qualified-rate
per creative and per ad set from the CRM once a cohort matures (30–60 days for
high-consideration products) and flag divergence. Report only.

**Concept-level prior.** Qualified-rate is a property of the *concept* — the
angle, the promise, the persona addressed — not of the individual asset. Once
matured qualified-rates exist per concept, carry them as a multiplier on the CPL
target when comparing new assets *within* that concept. Not "this creative
produces good leads", which is unknowable inside the window, but "this concept
historically qualifies at 40% vs 15%, so judge against an adjusted target".

> **Join prerequisite.** This requires concept identity to reach the CRM.
> Campaign-level UTMs only support a *campaign*-level qualified rate. Calling
> that a concept-level rate is wrong precisely when it matters most — when a new
> angle is tested inside an existing campaign. Where `utm_content` does not
> carry ad or concept identity, say so rather than substituting the campaign
> rate silently.

**Daily output shape:** two lists — acted on within bounds, and escalated. An
escalation list that is empty on quiet days and non-empty on the days that
matter means the framework is working.

---

## 9. Reporting and audit trail

**Date-stamp the break.** With a comparison window ending 3–4 days back, anything
detected began roughly four days ago. Report when it started, not only that it
exists.

**Report competing hypotheses, not a verdict.** Where two causes fit the
evidence, give both, the evidence for each, and — most importantly — **the
single check that would discriminate between them**. Faster to resolve than a
confident wrong answer.

**State the evidence path.** Which rung broke, what the decomposition
contributions were, which gates cleared. A conclusion without its path cannot be
audited, and auditability is the point of this phase.

**Log every write action**, once write access exists: what changed, when, why,
and the metric state at decision time. This feeds directly back into the
change-history check — the agent's own edits are a leading suspect in tomorrow's
anomaly.

**Never report a silent cap.** If coverage was bounded — top-N, sampling, a
failed sub-fetch — say what was dropped. Silent truncation reads as "covered
everything".
