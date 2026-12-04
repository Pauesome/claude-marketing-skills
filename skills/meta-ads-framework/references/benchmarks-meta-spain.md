# Meta Ads Benchmarks — Spain (EUR)

Meta slice of the cross-platform benchmark file. Google, LinkedIn and TikTok
sections are omitted — this pack is Meta-only.

All figures below are **guidance ranges, not hard cutoffs**. A campaign below a
target on one metric but with healthy **ROAS or CPA** is not a failing campaign —
score it as WARN, not FAIL, and always weight ROAS and CPA above raw rate
metrics (CTR, CVR, CPC). Good campaigns routinely sit below the averages here.

All currency is **EUR**. IVA (21%) is **excluded** from ad spend; include IVA
only when computing gross-margin-based metrics (Break-Even CPA, LTV:CAC).
Flag unit-economics calculations that mix with-IVA revenue and without-IVA
spend — that produces misleading margins.

---

## Scoring Scale (applies to every audit skill)

| Grade | Score | Meaning |
|---|---|---|
| A | 90–100 | Minor optimizations only |
| B | 75–89 | Some improvement opportunities |
| C | 60–74 | Notable issues need attention |
| D | 40–59 | Significant problems present |
| F | <40 | Urgent intervention required |

Severity multipliers for individual checks:
- **Critical** (×5.0) — revenue/data loss risk, fix immediately
- **High** (×3.0) — significant performance drag, fix within 7 days
- **Medium** (×1.5) — optimization opportunity, fix within 30 days
- **Low** (×1.0) — best practice, minor impact

Pass = full credit. Warning = 50% credit. Fail = 0% credit.

---

## Meta Ads (Spain)

### Rate & Quality Benchmarks

| Metric | Pass | Warning | Fail | Notes |
|---|---|---|---|---|
| EMQ (Purchase event) | ≥ 8.0 | 6.0–7.9 | < 6.0 | Lower CVR clients still need EMQ ≥ 6 |
| Event dedup rate | ≥ 90% | 70–90% | < 70% | |
| CTR | ≥ 1.0% | 0.5–1.0% | < 0.5% | Retail often below Spain B2B |
| Creative formats active | ≥ 3 | 2 | 1 | Image, video, carousel, collection |
| Creatives per ad set | ≥ 5 | 3–4 | < 3 | |
| Prospecting frequency (7d) | < 3.0 | 3.0–5.0 | > 5.0 | |
| Retargeting frequency (7d) | < 8.0 | 8.0–12.0 | > 12.0 | |
| Learning Limited ad sets | < 30% | 30–50% | > 50% | |
| Budget per ad set | ≥ 5× target CPA | 2×–5× | < 2× | |
| Andromeda distinct creatives | ≥ 10 | 5–9 | < 5 | Genuinely distinct concepts, not variations |

### Budget Minimums (EUR/day)

| Scope | Minimum | Note |
|---|---|---|
| Ad set (manual) | €15/day | ≥ 5× target CPA recommended |
| Advantage+ Sales campaign | €75/day | Lower starves learning |
| Learning-phase minimum spend | ≥ 5× CPA × 7 days | Sustained |

---

## Cross-Channel / Business Unit Economics

These ratios are **margin-driven, not region-driven** — keep universal:

| Metric | Pass | Warning | Fail |
|---|---|---|---|
| LTV : CAC | ≥ 3 : 1 | 1 : 1 – 2 : 1 | < 1 : 1 |
| MER (e-commerce) | 3×–8× | 2×–3× | < 2× |
| MER (SaaS) | 5×–10× | 3×–5× | < 3× |
| MER (local service) | 3×–8× | 2×–3× | < 2× |
| CAC payback (SaaS) | ≤ 12 months | 12–18 | > 18 |

### Break-Even Formulas (Spain)

```
Break-Even CPA  = AOV × Gross Margin %         (both pre-IVA)
Break-Even ROAS = 1 / Gross Margin %
```

Always compute margin on **pre-IVA** revenue and **pre-IVA** spend. If the
client reports revenue with IVA included, divide by 1.21 before using it here.

---

## Kill / Scale Rules

**Creative-level kill and scale decisions are not made here.** They are owned by
`mcp-paid-media:get_creative_verdicts` — an exact Poisson test where the
threshold is a function of cumulative spend, so it is trigger-happy at neither
low nor high spend. See `paid-media-diagnostics.md` §6 for the decision table.

Three fixed rules previously lived here and were deleted, because each
contradicted that model:

| Deleted rule | Why |
|---|---|
| `Creative kill: CTR < 50% of benchmark, ≥1 000 imps` | CTR-based kill on a lead objective, at a volume below any significance gate, against an industry benchmark that the statistical-hygiene rules forbid |
| `3× Kill: CPA > 3 × target, ≥7d ≥20 clicks` | Fixed multiplier. The Poisson threshold varies with spend; a flat 3× fires too early at low spend and far too late at high spend |
| `Ready to scale: ≥50 conv/week` | Inert at these volumes, and budget changes escalate to a human regardless |

Still valid — these are pacing/operational conventions, not statistical verdicts:

| Rule | Threshold | Data required | Action |
|---|---|---|---|
| No-conv kill | 0 conversions | ≥ €80 spend or ≥ 50 clicks | Pause and diagnose |
| ROAS kill | ROAS < 50% of target | ≥ 14 days | Cut budget 50% or pause |
| 20% Scale | Budget increase | Any scale event | Cap at +20% per change; wait 3–5 days before next |

Note the 20% Scale rule constrains *how* a budget change is executed once a
human has approved it. It does not authorise one — under the action boundary,
changing an ad set's budget size is always an escalation.

---

## Testing & Statistical Significance

Sample size per variant (95% confidence, 80% power):

| Baseline CVR | 5% MDE | 10% MDE | 20% MDE | 30% MDE |
|---|---|---|---|---|
| 1% | 612 000 | 153 000 | 38 300 | 17 000 |
| 2% | 302 400 | 75 600 | 18 900 | 8 400 |
| 5% | 116 800 | 29 200 | 7 300 | 3 200 |
| 10% | 55 200 | 13 800 | 3 450 | 1 530 |

Duration: minimum 7 days (weekly patterns). Maximum 28 days (seasonal drift).
Learning phase floor: Google 7–14 d, Meta 3–7 d, LinkedIn 7–14 d.

---

## Quick Wins (applied to any audit output)

An audit finding is a **Quick Win** when:
- Severity = Critical or High
- Estimated fix time < 15 minutes
- Sort by `severity_multiplier × estimated_impact` DESC
