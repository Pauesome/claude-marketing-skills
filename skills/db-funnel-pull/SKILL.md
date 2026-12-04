---
name: db-funnel-pull
description: >
  Read the funnel (leads → precali → cuali → won) from the latest Neon
  dashboard_snapshot over a window, with cohort-view, source/campaign
  breakdown, and day/week/month granularity — the dashboard's numbers from the
  CLI. Use when the user says "funnel", "leads by source", "conversion by
  campaign", "funnel last 30 days", "per_marker vs entry_date", or "funnel by
  week". Reads the stored snapshot — NOT live HubSpot (use hubspot-funnel-audit
  for a fresh CRM pull).
---

# DB Funnel Pull

Thin consumer of the snapshot read layer ([[db-reader]]). Aggregates
`funnel_daily` / `sources_daily` / `campaigns_daily` (and their `_entry_date`
cohort variants) over a window, bucketed by granularity, optionally filtered to
one source/campaign series.

## Boundary (avoid cannibalization)

- Not `hubspot-funnel-audit` — that fetches live from HubSpot and audits the
  funnel. This reads the *already-computed* daily rows from the snapshot
  (instant, no API quota), bounded by the snapshot's latest day.
- Not `dashboard-builder` — it does not build/push; it reads what's built.

## The command

```bash
# Account funnel, last 30 days, weekly buckets (includes spend + CPL)
npx tsx scripts/funnel-report.ts --client <id> --days 30 --granularity week

# Explicit range, monthly
npx tsx scripts/funnel-report.ts --client <id> --start 2026-05-01 --end 2026-05-31 --granularity month

# By source, one series (counts only — see spend note below)
npx tsx scripts/funnel-report.ts --client <id> --days 30 --by source --series google

# Retroactive cohort view (every stage bucketed by createdate)
npx tsx scripts/funnel-report.ts --client <id> --days 90 --view entry_date
```

Flags: `--view per_marker|entry_date`, `--by none|source|campaign`,
`--series <label>`, `--granularity day|week|month` (omit = single total),
`--as-of <date>` (historical snapshot). Output: `buckets[]` with leads/precali/
cuali/won (+ spend/cpl/cp_precali/cp_cuali when `--by none`).

## Reading the result — the two traps

1. **Cohort view.** `per_marker` (default) buckets each stage by its own date —
   non-retroactive, matches "what happened this week". `entry_date` buckets all
   stages by the lead's createdate — retroactive, matches "how is the May
   cohort maturing". Pick deliberately and say which you used.
2. **Spend is account-level only.** `daily_spend` has no per-source/campaign
   split, so CPL is emitted **only for `--by none`**. For full-period per-source
   spend + CPL, read the pre-aggregated `sources[]` via [[db-reader]]
   `--key sources`. Never divide account spend by a single source's leads.

Stage labels are client-specific (LeadGenCo precali/cuali/mandato; SaaSCo uses
demos and has no cuali). Read `clients/state/<id>.md` for the right vocabulary
before presenting — the script emits generic `precali`/`cuali`/`won` keys.

## Hard rules

- Use `scripts/funnel-report.ts` — never hand-roll the aggregation/bucketing.
- State the view (per_marker/entry_date) and the run_date.
- Emit CPL only at account level; redirect per-source spend to `sources[]`.
- Generic across clients via `--client`.
