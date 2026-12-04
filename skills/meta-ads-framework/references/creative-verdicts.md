# Creative verdicts — the operational contract

The two verdict axes in `paid-media-diagnostics.md` §6 are implemented by two
pure modules, bundled here for audit:

- `modules/creative-scaling.ts` — the **level** axis. Exact Poisson bands.
  KILL / WAIT / SCALE.
- `modules/creative-fatigue.ts` — the **trend** axis. CTR decay across two
  consecutive halves. fatigued / watch / healthy / insufficient.
- `modules/creative-scaling-map.ts` — the orchestration layer that fetches,
  aggregates and classifies. Not a verdict source itself, but it decides the
  **inputs**, and its defaults change what the verdicts mean.

In this environment those modules run behind `get_creative_verdicts`. **Call the
tool. Never reimplement either axis, and never restate a threshold from these
files** — they are here so a finding can be traced, not so numbers can be copied
into prose. The constants are deliberately absent from this document.

---

## What the verdict actually claims

The level axis answers one question: **at this cumulative spend, is this ad's
CPA statistically distinguishable from the target?** Not "is it good". Not "is
it better than its siblings". The Poisson model asks whether the observed
conversion count is a surprising draw under the target CPA.

Two consequences that get misread constantly:

- **WAIT is not a mild KILL.** It means the evidence does not yet separate this
  ad from target. Reporting WAIT ads as underperformers is a category error.
- **Below a spend floor, no kill boundary exists at all.** The model returns an
  infinite kill CPA and the ad cannot be classified KILL however bad its CPA
  looks. This is intentional: it refuses to judge on insufficient evidence. An
  account with zero KILL verdicts may be an account with zero cheap failures, or
  an account where nothing has spent enough to be judged. **Those are different
  findings and must be reported differently.**

The trend axis answers: **is a currently-acceptable ad decaying?** It compares
impression-weighted CTR across two consecutive equal halves, anchored on the
last day present in the series — not on today. A stale snapshot still splits
correctly, but a series that ends three days ago is measuring a window that
ended three days ago. Say which window was measured.

---

## Six traps in the inputs

These come from `creative-scaling-map.ts` and are properties of the data the
verdict was computed on, not of the verdict. Every one of them can turn a
correct verdict into a wrong report.

**1. The target may be the account's own average.** When no target CPA is
supplied, the map falls back to the blended CPA of the window and records this
in `target_source`. Under a blended target, SCALE means "better than your own
average", not "better than your goal" — and roughly half the estate sits on each
side by construction. **Always read `target_source` and state it in the output.**
A SCALE list built on a blended target, presented as if it were built on a
business target, is the most misleading thing this pipeline can produce.

**2. Conversions are platform-reported.** `conversion_basis` is `platform` —
Meta's attributed conversions, never CRM. Where the CRM disagrees with Meta
(different volume, different lag, different definition), the verdict is computed
on Meta's numbers. If the report elsewhere quotes a CRM-derived CPL, the two
figures are not comparable and the report must say so rather than letting the
reader assume one target applies to both.

**3. Active-only by default.** The map filters to ads whose ad set and campaign
are also active. A paused ad — including one paused *because* of a previous kill
verdict — does not appear. The creative map is a picture of what is running, not
of what ran. Never describe it as account-wide creative coverage, and never
compute a concept count from it and compare that against an account-level
diversity threshold.

**4. Spend and conversions are cumulative over the window.** Change the window,
change every verdict. Two reports on different windows are not comparable, and a
verdict is only meaningful next to the window it was computed on. Stamp the
window.

**5. `insufficient` is a real status and is not `healthy`.** When either half of
the comparison lacks the minimum impressions, the trend axis returns
`insufficient`. Rolling that into "no fatigue detected" is the single most
common way this pipeline produces a falsely clean report. Report the count of
`insufficient` ads explicitly, every time.

**6. Hold rate is surfaced but not used.** The two-second hold rate travels
alongside the CTR series as a leading indicator. It carries **no weight in the
verdict**. Cite it as context if useful; never present it as the reason an ad
was flagged.

---

## Level and trend are orthogonal — keep them that way

The action table in `paid-media-diagnostics.md` §6 is the only place the two
axes combine. A SCALE ad that is fatigued and a WAIT ad that is fatigued need
opposite responses, and collapsing them into one "needs attention" list destroys
the distinction the two-axis model exists to preserve.

Report both axes for every ad, always. Never a single blended creative score.

---

## Frequency vs CTR — resolved 2026-08-21

`meta-diagnostics.md` makes frequency the primary fatigue signal at ad-set
level. The trend module is CTR-based. These were logged as a conflict; they are
not one.

Frequency **is** exposed at ad level by the Insights API. But it is a window
metric — `impressions / reach` over the queried range — and reach is a
de-duplicated unique count, so a daily series returns near-1.0 values that
cannot be summed or averaged into anything meaningful. The trend module consumes
a daily series. Frequency is simply invalid in that shape.

So:

- The **per-ad** trend verdict is CTR-based because of the series requirement,
  not because the platform hides frequency. The module docstring's phrasing
  ("neither platform exposes it per-ad-per-day") is misleading and should be
  read as "not in a usable daily shape".
- The **ad-set-level** saturation finding uses the three-signal composite with
  frequency primary, computed from window queries.
- Per-ad window frequency **is** obtainable if a skill wants it — one query per
  window. It is simply not what the automated trend verdict runs on.

Attribute findings to the evidence that produced them. A CTR-decay verdict is
not a frequency finding, and a frequency finding is not a module verdict. That
attribution rule stands; the underlying contradiction does not.
