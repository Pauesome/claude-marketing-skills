---
name: db-spend-report
description: >
  Report ad spend by platform over a window (today / last-N-days / MTD /
  custom range), read from the latest Neon dashboard_snapshot's daily_spend
  array. Fast, zero ad-platform API quota. Use when the user says "how much
  did we spend", "spend last 7 days", "Google Ads investment", "spend by
  platform", "MTD spend", or asks for a stored spend figure. NOT live pacing
  vs target (use ads-pacing-monitor) and NOT a fresh API pull (use the
  platform audit skills) — this reads the already-computed snapshot.
---

# DB Spend Report

Thin consumer of the snapshot read layer ([[db-reader]]). Pulls
`daily_spend[]` (`{date, google_ads, meta_ads, tiktok_ads?}`) from the latest
`dashboard_snapshots` blob and aggregates a window.

## Boundary (avoid cannibalization)

- **Not `ads-pacing-monitor`** — that projects EOM vs a monthly target using
  *live* MCP tools. This is a historical read of stored spend. If the user asks
  "am I on track / will I overspend", hand off to `ads-pacing-monitor`. The
  snapshot already carries a `forecast.spend.projected_eom` if they only want
  the stored projection — read it via [[db-reader]].
- **Not a platform audit** — no efficiency/quality analysis here, just spend.

## The command

```bash
# Last N days (defaults to 7) — optionally one platform
npx tsx scripts/spend-report.ts --client <id> --days 7
npx tsx scripts/spend-report.ts --client <id> --days 7 --platform google_ads

# Explicit range (e.g. MTD: --start <month-1st> --end today)
npx tsx scripts/spend-report.ts --client <id> --start 2026-06-01 --end 2026-06-12

# Against a historical snapshot
npx tsx scripts/spend-report.ts --client <id> --days 30 --as-of 2026-05-15
```

Output JSON: `by_day[]` (per-platform + total), `totals` per platform,
`grand_total`, `avg_per_day`, plus the `window` actually covered and the
source `run_date`.

## Reading the result

- The window clamps to available `daily_spend` data — if you ask `--days 7` but
  the latest day in the snapshot is older than today, the window ends there.
- **Always tell the user the `run_date` and the window end date**, so they know
  how fresh the spend is. Today's spend is absent until the snapshot is rebuilt.
- For "by platform" with no `--platform`, all of `spend_platforms[]` are summed
  per day and totalled separately.

## Client context

Read `clients/state/<id>.md` for the active monthly budget before commenting on
whether spend is high/low — the raw figure means nothing without the target.
Don't compute pacing here; just report and, if pacing is the real question,
point at `ads-pacing-monitor`.

## Hard rules

- Use `scripts/spend-report.ts` — never hand-roll the aggregation.
- Surface `run_date` + window end; flag staleness vs today.
- Generic across clients via `--client`.
