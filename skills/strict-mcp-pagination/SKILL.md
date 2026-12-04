---
name: strict-mcp-pagination
description: >
  Enforce complete pagination before analyzing MCP artifact data. Use this skill
  whenever you are working with read_artifact, paginated MCP tools, or artifacts
  from Raileway, HubSpot, Google Ads, or any other MCP server that returns
  has_more, next_offset, or total_rows fields. This skill is mandatory any time
  you retrieve artifact data for analysis, reporting, spend calculations, CPL,
  campaign metrics, lead counts, or date-based aggregations — even if the first
  page looks complete. Never skip this skill when artifact data is involved.
---

# Strict MCP Pagination

You are working with MCP tools that may return either direct query results or paginated artifacts.

**Core rule:** Always choose the cheapest exact retrieval strategy before making any calls. Never estimate from partial data.

---

## Retrieval Strategy Hierarchy

Choose the **cheapest strategy that returns exact results**. Prefer in this order:

1. **Server-side aggregate tools** — If a tool can return the pre-computed aggregate (sum, count, total) server-side, use it. No pagination needed.
2. **Direct query totals** — If a direct query response includes an exact `total_count`, `total`, or equivalent for the requested slice, use that value directly.
3. **Full artifact pagination** — Only if neither of the above yields exact results, paginate through the full artifact.

Never use row-level retrieval when an aggregate endpoint exists.

---

## Pre-Execution Planning

Before making any tool calls:

1. Identify the cheapest exact retrieval strategy from the hierarchy above.
2. **Estimate the number of tool calls** required to complete that plan (e.g., "3 weekly queries" or "~5 artifact pages at 100 rows/page").
3. If the estimated cost is too high (too many calls, risk of timeout, or data volume too large), **do not start**. Report the limitation clearly:
   - What was requested
   - Why the exact plan is not feasible
   - What a feasible alternative scope would be (smaller date range, fewer segments, etc.)
4. Once a plan is chosen, commit to it. Do not switch strategies mid-task unless the current strategy fails.

**Never start a partial retrieval with the intent to approximate the rest later.**

---

## Artifact Pagination Rules

- `read_artifact` is paginated.
- If `has_more=true`, call `read_artifact` again with the same `job_id` and `offset=next_offset`.
- Keep the same `limit` unless there is a reason to change it.
- Do not use `max_rows` as a substitute for pagination.
- Do not analyze partial artifact pages when more pages are available.

### Pagination Loop Template

```
page 1:  read_artifact(job_id=X, offset=0,    limit=100)  → rows 0–99,    has_more=true,  next_offset=100
page 2:  read_artifact(job_id=X, offset=100,  limit=100)  → rows 100–199, has_more=true,  next_offset=200
page 3:  read_artifact(job_id=X, offset=200,  limit=100)  → rows 200–249, has_more=false
→ all 250 rows retrieved. Proceed to aggregation.
```

---

## Direct-Query Rules

- If a tool response includes an exact `total_count` or `total` for the requested slice, use that exact total without reading the artifact.
- When using direct queries for time-sliced analysis, query **all required time slices systematically** before calculating metrics.
- Do not mix direct-query totals with partial artifact data for the same metric.

---

## Time Range Completeness

- **Never present a complete analysis if only part of the requested time range was fetched.**
- If a weekly, monthly, or custom range analysis is requested, all periods must be retrieved before any aggregation or summary.
- **Never fill missing periods using overall averages, residual totals, or interpolation.** Each period must have data retrieved from source.

### Weekly Analysis Rules

1. Prefer aggregate weekly endpoints if available (check server-side strategy first).
2. Otherwise, issue exact weekly queries systematically — one per week, in order.
3. Only calculate totals, averages, or trends **after all weeks are retrieved**.
4. If a weekly query fails or returns incomplete data, stop and report which weeks are missing. Do not compute with partial weeks.

---

## Execution Discipline

1. **Plan:** Identify strategy, estimate call count. If too expensive, stop and report.
2. **Execute:** Run the plan completely — all pages, all weeks, all required slices.
3. **Aggregate:** Only after all data is retrieved, perform calculations.
4. **Report:** Summarize results. Flag any discrepancies found during retrieval.

---

## Failure Handling

| Situation | Action |
|---|---|
| Exact plan requires too many calls | Stop before starting. Report scope and suggest a smaller feasible request. |
| Pagination fails mid-way | Report clearly: what was retrieved, what is missing, why calculation cannot be completed. |
| Direct query lacks exact totals needed | Switch to full artifact pagination. |
| `has_more=true` but no `next_offset` | Stop, report pagination API error. |
| Page returns same rows as previous page | Stop, report pagination loop failure. |
| Row count ≠ `total_rows` after all pages | Report discrepancy before computing. |
| One or more weeks missing in weekly analysis | Stop. Do not calculate. Report which weeks failed. |

**Never approximate from incomplete data. Never fill gaps with estimates.**

---

## Quick Reference

```
Plan (cheapest exact strategy + call estimate)
  → If too expensive: stop and report
  → If feasible: execute completely
      → Artifact: loop until has_more=false
      → Weekly: retrieve all weeks before calculating
  → Aggregate → Compute → Report
```
