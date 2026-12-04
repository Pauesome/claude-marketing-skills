# Meta Ads Diagnostics — platform layer

Meta-specific layer over `paid-media-diagnostics.md`. **Read the core file
first** — the identity, the log decomposition, the gate order, the two creative
axes, the statistical hygiene and the action boundary all live there and are not
repeated here.

This file holds only what is Meta-shaped: how the delivery system works, which
drivers sit under which node, how the account is structured, and which platform
facts have a date on them.

---

## Standing account context

- **ABO always, never CBO.** Any inference depending on budget mode assumes
  ad-set budgets.
- Campaigns segmented **per product and/or buyer persona** where justified (see
  Segmentation rule below).
- Market Spain, currency EUR.
- Compliance defers to `compliance-eu-spain.md`. Creative specs to
  `platform-specs.md`.

---

## How Meta's delivery system works (2026)

Five systems, and the diagnostic consequences of each. This matters because
several classic Meta diagnoses are now wrong.

| System | Role | Diagnostic consequence |
|---|---|---|
| **Andromeda** | Retrieval — narrows millions of ads to ~1–1.5k candidates per impression by reading the creative itself | Creative-first, not audience-first. Narrow targeting *constrains* the model. Delivery can be suppressed for reasons that have nothing to do with your bid. |
| **Lattice** | Unified ranking across objectives and surfaces | Performance on one surface informs another. Isolating a placement to "test it cleanly" is less meaningful than it was. |
| **GEM** | Trillion-parameter teacher model, distilled into the serving models | Prediction quality for a *new* ad is much better than cold-start used to be — content similarity carries prior information. |
| **UTIS** | Survey-based interest-match calibration feeding Ad Quality | Part of your quality score is derived from user surveys you cannot see or influence. Do not over-explain ranking drops. |
| **Adaptive Ranking** | Serving infrastructure | No direct diagnostic consequence. |

Auction clearing is still:

```
Total Value = (Bid × Estimated Action Rate) + Ad Quality
```

Creative quality now dominates outcomes. CPM rises when creative quality drops
or when competitors improve their estimated action rate.

### Entity IDs — the mechanic behind creative diversity

Andromeda clusters visually similar ads under one **Entity ID** sharing a single
retrieval ticket.

| Does NOT create a new Entity ID | DOES create a new Entity ID |
|---|---|
| Headline or body text change on the same image | Fundamentally different visual concept |
| Crops, colour shifts, aspect-ratio variants | Different format (UGC vs studio vs motion graphic) |
| Different intro on the same video footage | Different persona, desire or awareness stage |

A library of 50 minor variations performs like 1 ad. Ten genuinely distinct
concepts perform like ten.

This is why the core file's concentration ratio is a **lower bound** on Meta: an
ad set with 10 ads may hold 2 retrieval tickets. Meta does not expose Entity IDs,
so we measure ad-ID concentration and record the caveat.

---

## Driver map — Meta fills

Node skeleton and cross-node rules are in the core file. Meta's drivers:

**Spend** — daily/lifetime budget, cost or bid caps suppressing delivery,
account spend limit, ad schedule, learning-phase resets from edits, payment
failures, audience too small to spend the budget.

**CPM** — auction demand (seasonality, category, competitor entry), audience
breadth and exclusions, geo, placement mix (Reels and Audience Network cheap,
Feed expensive), optimization-event rarity, bid strategy, frequency and pool
exhaustion, and the quality / engagement / conversion rankings, which act as a
direct discount on clearing price.

**CTR** — creative concept and hook (first 3s / thumbstop), format and aspect
ratio per placement, primary text, offer clarity, audience-message fit, CTA,
social proof accumulated on the post ID, fatigue via frequency.

**LPV rate** — LCP and mobile speed, redirect chains, consent banner blocking
the pixel, broken UTMs, Meta in-app browser behaviour, geo/IP blocks, 404s.

> **The consent trap.** The common Spanish failure is not the banner blocking
> *render* — it is the banner blocking the *pixel* until consent. The page loads
> fine and the landing page view is simply never measured. That looks identical
> to a site problem and is not one. Discriminate by comparing GA4 sessions from
> Meta against Meta link clicks over the same window.

**CVR** — message match with the ad, above-the-fold clarity, form length and
field friction (phone number is usually the most expensive field), trust
signals, offer strength, price transparency, mobile form UX, instant form vs
landing page. Instant forms are a trade-off, not an optimisation: they lift CVR
and depress lead quality.

---

## Metric definitions on Meta

| Rung | Metric | Source |
|---|---|---|
| Attention | `link_ctr` = `inline_link_clicks` / impressions | insights field |
| Attention | hook rate = `video_view` / impressions | `actions` array |
| Attention | hold rate = `thruplay` / `video_view` | insights field |
| Transit | `lpv_rate` = `landing_page_view` / `inline_link_clicks` | `actions` + insights |
| Transit | cost per LPV | derived |
| Persuasion | leads / LPV | derived |

**`video_3_sec_watched_actions` was removed in Graph v25** — probed and
confirmed `(#100) not valid for fields param`. Hook rate derives from the
`video_view` action type inside `actions`, which is in the deprecation-safe
field family (`unique_actions` / `cost_per_unique_action_type` were gutted;
`actions` / `cost_per_action_type` were not).

**Attribution windows are pinned** in the adapter to `7d_click` + `1d_view`
rather than inherited from the account default. See the regime-change note below.

---

## Frequency — primary signal, corroborated

Frequency is the **primary** fatigue indicator in this account. It does not fire
alone: confirm with the full three-signal composite before reporting a finding.

```
1. frequency elevated vs the ad set's own baseline     ← primary
2. link CTR declining over a two-week window           ← confirmation
3. distribution declining at flat budget               ← confirmation
```

Signal 3 is the Andromeda-suppression leg: impressions falling while budget is
unchanged means retrieval is losing, which is a creative-diversity problem, not a
bidding one.

Read levels against the ad set's own trailing baseline (core file §7), not an
industry benchmark. Thresholds for the automated verdict belong to
`get_creative_verdicts` (trend axis) — do not restate them here.

Frequency is a declared **cross-node driver**: it raises CPM and depresses CTR
at the same time. Report it against both nodes.

### What the API actually exposes — corrected 2026-08-21

Frequency is a standard Insights field and **is available at ad level**, exactly
as Ads Manager shows it. Earlier notes claiming otherwise were wrong. What is
genuinely constrained is the *shape*, and the constraint is mechanical:

- **Frequency is a window metric, never a series.** `frequency = impressions /
  reach`, and reach is a de-duplicated unique count. Request it with a daily
  increment and every day returns its own near-1.0 value, because almost nobody
  sees an ad twice in one day. Those values cannot be summed or averaged into a
  window figure. To get 7-day frequency you make a query whose range **is** the
  7 days. A rolling series therefore costs one call per window, not one call
  with a daily breakdown.
- **Hourly breakdowns return reach and frequency as literally 0.** Unique fields
  are unsupported alongside `hourly_stats_aggregated_by_*`. Any frequency figure
  derived from an hourly query is a zero, not a measurement.
- **The per-user distribution is a Reach & Frequency product.** The
  `frequency_value` breakdown is documented as the number of times an ad *in a
  Reach and Frequency campaign* was served to each account. R&F is reserved
  buying. On an auction account it is not available, so the true saturation
  inflection point cannot be observed — only inferred from window frequency
  against outcome.
- **Reach can be silently withheld.** Since June 2025, breakdown queries with
  start dates older than 13 months omit reach and everything derived from it
  (frequency, CPP). The same omission happens when the reach-specific throttle
  is breached — the response simply arrives without the field. Treat a missing
  reach as *unknown*, never as zero, and check whether a throttle or retention
  boundary explains it before reporting "frequency unavailable".

**Consequence for the axes.** The per-ad trend verdict consumes a daily series,
and frequency is invalid in that shape — that, and not platform secrecy, is why
the automated verdict is CTR-based. Ad-set frequency and per-ad CTR decay are
therefore complementary by construction, not competing definitions.


---

## Structure rules

### Segmentation

> Segment on **audience** only where budget control or compliance requires it.
> Every such split must clear the learning threshold (50 optimisation events per
> 7 days) or it costs more than it buys.
>
> Segment on **function** (testing vs winners) freely. It does not constrain
> retrieval — both ad sets fish the same pool — and a protected testing budget
> is the documented remedy for winner-take-all allocation.
>
> Never run the same creative in two ad sets sharing an audience. One Entity ID,
> two bidders, self-inflicted auction pressure.

The reasoning: Andromeda penalises **audience** fragmentation because narrow
definitions shrink the retrieval pool. It has no opinion on **functional**
fragmentation. Persona differentiation is one of the things that mints a
distinct Entity ID at the *creative* layer — so personas belong in creative, and
structure exists for budget control.

### Why the testing ad set is not optional

Andromeda allocates on predicted performance, and early impression volume
compounds. Good ads receive near-zero spend because of *allocation*, not
quality. A separate testing ad set with protected budget is the remedy.

Observed on one lead-gen account: ad sets **with** a testing counterpart run `top1 ≈ 21%`
(12 ads sharing delivery). Ad sets **without** one run `top1 ≈ 83%`, with three
ads receiving €4, €25 and €45 over 30 days — starved, not tested.

### Learning phase

```
exit threshold     = 50 optimisation events per 7 days
minimum daily spend = (target CPA × 50) ÷ 7
```

Ad sets that cannot reach the threshold at their current budget show Learning
Limited **indefinitely**. Per the core file, that escalates as a config error —
either fund it to the formula above or fold it into another ad set.

`get_meta_adset_performance` computes this per ad set: `required_daily_budget`,
`funding_gap`, and `permanently_limited`. Note that Meta frequently returns
`learning_stage_info` **without a status** — the object carries only
`attribution_windows` and `last_sig_edit_ts`. `status_reported: false` marks
those rows, and there the derived funding gap is the primary evidence, not a
corroboration of a status. UNKNOWN never means "not learning".

### Audience overlap

Two broad ad sets on the same audience overlap by construction. **The remedy is
merge, not exclusions** — exclusions narrow the audience, and narrowing raises
CPM under Andromeda. This inverts the pre-Andromeda advice.

### Blast radius under ABO

A disapproval keeps budget inside the ad set and redistributes it across
surviving ads. Impact scales with the concentration ratio: one ad holding 70% of
leads produces a real sudden drop; four even ads barely register.

Correlated failure across ad sets within a campaign indicates a **shared cause at
or above campaign level** — ABO rules out budget coupling as the explanation, but
not shared creative (same post ID), shared pixel event, or overlapping audience
pool. Do not over-claim it as a campaign-*setting* cause.

---

## Action boundary — Meta specifics

Core file §8 owns the invariant. Meta's mapping:

**Autonomous** — pause an ad failing the level test; promote a tested asset from
the testing ad set into the winner ad set (pausing the original, per the
same-creative rule above); reallocate within an ad set's fixed budget.

**Escalate** — any Advantage+ Audience toggle (population-changing, so
non-adoption must never be scored as a plain failure); any targeting widening;
any new angle or concept; **any change to an ad set's budget size**, which under
ABO is the only way to change spend at all.

**Post ID.** When promoting a winner, duplicate using the existing post ID.
Recreating the ad resets accumulated social proof, which is itself a CTR driver.

---

## Dated platform facts

Things with an expiry. Check before relying on them.

**March 2026 — attribution regime change.** Click-through attribution narrowed to
**link clicks only**. Social interactions (like, comment, share, save, video ≥5s)
moved to a new **engage-through** bucket on a fixed 1-day window with no 7-day
option. Engaged-view threshold moved from 10s to 5s.

Consequences:
- Reported click-through conversions fell platform-wide with no real change.
- **Any baseline window spanning March 2026 mixes two definitions.** Pin trailing
  baselines to post-March-2026.
- Year-over-year comparison crosses the boundary and is disabled until a clean
  year exists.
- Add "attribution regime change" and "was incremental attribution toggled?" to
  the phantom-drop checks in any anomaly diagnosis.

**Incremental attribution** reports fewer conversions *by design* (causal
modelling, randomised control groups) and removes editable windows entirely.
Toggling it looks exactly like a CPL spike. It is a change-history check, not a
performance finding.

**CPM drift.** Roughly +20% year-over-year at the time of writing. Any YoY CPM
comparison needs a deflator or it manufactures a finding from market drift.

**Graph v25 deprecations.** `unique_actions` and `cost_per_unique_action_type`
are reduced to four action types — do not use them. `actions` and
`cost_per_action_type` are unaffected. The reach/video retirement announced for
mid-2026 targets **organic** Page/Post insights, not the Ads Insights API;
ad-level `reach` and `frequency` remain available.

---

## Data completeness — a Meta-specific trap

Ads Insights with `time_increment=1` returns **ad-day** rows, not ad rows. A row
cap therefore slices ads mid-series, understating cumulative spend and
conversions, which shifts the Poisson kill/scale boundary and corrupts the
recent-vs-prior halves used for fatigue.

Fixed in `src/adapters/meta-creative.adapter.ts`: pagination runs to completion,
`limit` caps distinct **ads** (kept whole, ranked by spend), and an over-cap
condition throws rather than truncating. Regression probes:
`scripts/probe-ad-perf-truncation.ts`, `scripts/probe-creative-coverage.ts`.

Meta also throttles hard on repeated pulls. `graphGet` retries rate-limit and
transient codes with exponential backoff — a failed sub-fetch that returns an
empty block is a completeness failure and must surface as a warning, not a zero.
Transport is shared in `src/adapters/meta-graph.ts`; the per-adapter copies that
drifted apart are gone.

**Field availability is not a property of the endpoint.** It depends on the
token's scopes, the Graph version and the account's state, and Meta signals both
"this field does not exist" and "you may not read this field" as errors that kill
the entire call. Adapters therefore declare FIELD GROUPS with a criticality:
core groups must resolve or the call throws, optional groups are dropped one at a
time and each drop emits a warning naming the lost capability and the permission
that would restore it. A dropped group is never rendered as a zero. Adding a
field means adding it to a group, not to a flat list.

**Two ad-set traps that produce plausible wrong numbers:**

- *Reach is de-duplicated over the whole query window.* Summing daily reach
  counts every returning user once per day, so frequency built from it is wrong
  in the direction that hides fatigue. `get_meta_adset_performance` issues a
  separate aggregate call for reach and frequency and never reads them from the
  daily rows.
- *Budgets arrive in minor currency units.* `"6000"` is €60.00. This applies to
  `daily_budget`, `lifetime_budget`, `bid_amount`, and to the values inside a
  change event's `extra_data`.

## Change history — the Step 0 tool

`get_meta_change_history` wraps `act_<id>/activities`. Account-level by default,
which already covers every child object; each row names what it touched.

Every event is classified onto the driver map, flagged when it is significant
enough to restart learning, and carries the old→new diff with a percent change.
Three details that matter when reading it:

- **Budget diffs nest one level down** inside a `composite_data` envelope that
  repeats the key. The scalar is unwrapped; `pct_change` is the reliable half
  because it is unit-free.
- **`last_learning_exit`** appears in `extra_data` on delivery-affecting edits.
  It is Meta's own timestamp and beats any inference from the event type.
- **Retention is not silence.** The log stops at an undocumented horizon and an
  empty window is indistinguishable from "you asked too far back". Check
  `coverage.retention_boundary_suspected` before concluding nothing changed.

Unrecognised event types are classified `unknown` and **still returned**. Meta
adds types faster than the map tracks them, and dropping them manufactures a
clean history that did not happen.
