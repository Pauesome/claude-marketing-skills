---
name: dashboard-builder
description: >
  Build a snapshot dashboard for a Spanish client and publish it to the
  Postgres-backed Vercel app. Orchestration-only: the heavy lifting is in
  scripts/build-dashboard-snapshot.ts (data) and scripts/save-dashboard-snapshot.ts
  (push). The skill picks parameters, reads context, runs the scripts,
  and writes the qualitative narrative. Activate when the user says "build
  dashboard", "client dashboard", "looker dashboard", "performance dashboard",
  "weekly dashboard", or "dashboard for <client>".
---

# Dashboard Builder

Lightweight orchestrator that runs two canonical scripts and adds
interpretation. **Do not write ad-hoc TS for fetch / aggregate / push
logic** — the scripts are deterministic and version-controlled. If you
need behavior the scripts don't support, either flag it as a limitation
or extend the script in a separate session (don't fork inline).

## Required Inputs

- `client_id` (required) — confirm via `list_clients`.
- `date_range_end` — default today (system-provided current date).
- `date_range_start` — default `date_range_end − 365 days`.
- `pipeline` (optional) — pipeline key. Defaults to `is_default: true`.
- `publish_to_db` (optional, default `true`) — push snapshot to Postgres
  for the dashboard-app to render. Requires `DATABASE_URL` env var.

No mid-skill prompts. Fail fast on missing required inputs.

## Per-client dashboards (CRITICAL — read before running)

The dashboard-app is **multi-component, not multi-tenant-of-one-component**.
Three components live in `dashboard-app/components/`:

| client slug | component | data shape | terminology |
|---|---|---|---|
| `leadgenco` | `LeadGenCoDashboard.tsx` | legacy `DashboardData` (`precali`/`cuali`/`won` keys) | "Pre-cualificados", "Cualificados", "CpPreC", "CPCuali", "Mandato" |
| `saasco` | `SaaSCoDashboard.tsx` | `SaaSCoData` (`demos`/`won` keys, no `cuali`) | "Demos", "Coste / Demo" |
| anything else | generic `Dashboard.tsx` | legacy `DashboardData` with stage labels read from config | resolved from `kpis.precali_label` / `kpis.cuali_label` |

Routing is in `dashboard-app/app/[client]/page.tsx`. The `build-dashboard-snapshot.ts` script branches on `client.id === "saasco"` and emits the SaaSCo shape via `toSaaSCoShape()`. Every other client stays on the legacy shape.

**Don't conflate stage names across clients.** SaaSCo's "demo" is **not** LeadGenCo's "pre-cualificado". A demo is a scheduled meeting; a pre-cualificado is a soft sales-qualification. Mapping them to the same UI slot is a business-modelling error and was fixed in commit `84645b2`. If a future client's vocabulary diverges (e.g. "trial signup", "MQL"), add a per-client component and per-client data-shape branch — don't reuse another client's component just because the metric counts are similar.

## SaaSCo-specific behaviour

When `client_id === "saasco"`, the build script applies three SaaSCo-only transforms — they are NOT generic and NOT controlled by config (yet):

1. **Inbound-only filter.** Drops every row where `normalized_value === "offline"` or `raw_value` matches an offline marker (`-`, `null`, empty). These are SDR / CRM_UI / outbound contacts, not inbound leads. For SaaSCo 1y window this strips ~8.5k rows out of ~10.5k. Other clients keep offline counted.
2. **Source dedupe.** `buildSourceTotals` groups by `normalized_value` so `linkedin` + `linkedin-ads` collapse to one row. `transformSources` calls `aggregateBySeries` for the same reason. Other clients keep raw rows.
3. **Renamed JSON keys.** `total_precali` → `total_demos`, `cp_precali` → `cp_demo`, `pct_precali` → `pct_demos`, `precali_label` → `demo_label`. Funnel rows have `demos` instead of `precali`. Cuali fields stripped entirely. The component `saascoToGeneric` adapter remaps back to `precali` internally so the rollup utilities keep working.

If a second client needs the same inbound-only behaviour, promote the gate from `client.id === "saasco"` to a config flag (`hubspot.dashboard.exclude_offline: true` etc.) — don't hardcode a second slug.

## Step 1 — Three-file context load

Always read all three before doing anything else (project rule):

1. `clients/briefs/<client_id>.md` — sector, products, KPIs, sales-cycle
2. `clients/state/<client_id>.md` — current campaigns, blockers
3. Top 10 entries of `clients/logs/<client_id>.md` — recent context

This shapes:
- Whether the chosen window is sensible given sales cycle (LeadGenCo's
  90–150d cycle means a 28-day window misses most of the funnel).
- Which warnings to escalate vs treat as routine.
- The narrative voice in `DASHBOARD-NOTES.md`.

## Step 2 — Build the snapshot (canonical script)

Run from the project root:

```bash
DATA_MODE=live npx tsx scripts/build-dashboard-snapshot.ts \
  --client <client_id> \
  --start <YYYY-MM-DD> \
  --end <YYYY-MM-DD> \
  --out ./reports/<client_id>/<YYYY-MM-DD>-dashboard/
```

Outputs:
- `data.json` — V2 daily-resolution snapshot blob (the file you'll push).
- `DASHBOARD-NOTES.md` — skeleton with SCORE header, coverage stats,
  warnings list, and a "Hosted dashboard" placeholder.
- `_raw-*.json` — raw MCP responses for debugging.

The script's stdout is a JSON summary: `{ ok, distinct_sources,
distinct_campaigns, total_leads, total_spend, warnings_count, data_path }`.
Capture it. If `ok: false` or it crashes, surface the error verbatim
and stop — don't attempt repairs.

## Step 3 — Populate commentary (optional but recommended)

Before pushing the snapshot, edit `data.json` to add interpretation
into the `commentary` block. This is the value the skill adds beyond
what the script can compute.

The script seeds an empty commentary:
```json
{
  "commentary": {
    "summary": "",
    "recommendations": []
  }
}
```

Replace with real content. `summary` is markdown (paragraphs separated
by blank lines). `recommendations` is an array; each item has a
`title`, `body` (markdown), and `priority` (`high` | `medium` | `low`).

Tie the content to what the script wrote in `DASHBOARD-NOTES.md`:
- The summary mirrors the "Highlights" section but condensed for inline
  display.
- Recommendations come from cross-skill insights — budget reallocation
  (use `ads-budget-review` if applicable), creative refresh
  (`ads-creative-audit`), source attribution gaps
  (`hubspot-attribution-audit`), etc. If you have output from other
  audits this period, summarize their actionable items here.
- Reference URL filters when relevant: a recommendation about the
  meta source's CPL spike can link to
  `?sources=meta&start=2026-04-01` so the reader lands on the relevant
  view directly.

Edit the JSON file directly — `jq` or a small node one-liner works,
just keep the schema valid.

## Step 4 — Push to Postgres

```bash
npx tsx scripts/save-dashboard-snapshot.ts \
  --client <client_id> \
  --data ./reports/<client_id>/<YYYY-MM-DD>-dashboard/data.json
```

Skip this step (with a warning in `DASHBOARD-NOTES.md`) if
`DATABASE_URL` is not set. Never block local artifacts on a missing
DB connection.

The script's stdout is `{ ok, run_date, dashboard_url }`. The
`dashboard_url` field is the live dashboard URL (built from
`VERCEL_DASHBOARD_BASE_URL` env var); use it in the next step.

## Step 5 — Append narrative to DASHBOARD-NOTES.md

The script-written notes are mechanical (counts, warnings, URL).
Append your interpretation as additional sections:

- **Highlights** — 3–5 bullets calling out the most important findings.
  Numbers from `kpis` + sources detail. Tie to brief context (sector
  benchmarks, sales-cycle expectations).
- **Anomalies** — anything that needs human attention this week. Big
  CPL movement, source-mix shift, unmatched campaigns with material
  spend, low qualification rate vs prior cohorts.
- **Action items** — concrete next steps tied to the dashboard view.
  Link to specific filters (`?sources=meta` or `?start=2026-04-01`)
  rather than describing in prose.
- **Hosted dashboard URL** — replace the script's placeholder with the
  actual URL captured in step 3, plus 1–2 lines explaining what to
  click first.

## Step 6 — Update memory

After the dashboard is live, invoke `/update-memory` for the client.
Surface decisions made this run (window chosen, anomalies surfaced,
follow-ups scheduled). Don't duplicate the dashboard's data —
memory captures the *meta* (decisions / context), not the metrics.

## Hard Rules

- **CRM is the source of truth.** Conversions = HubSpot stage marker
  counts only. The script enforces this; never inject platform-reported
  conversion data into KPIs.
- **No ad-hoc fetch / aggregate code.** If `build-dashboard-snapshot.ts`
  doesn't support a need, document it in `DASHBOARD-NOTES.md` as a
  limitation. Don't write replacement TS in the skill.
- **Append-only memory.** History snapshots accumulate in Postgres;
  never run a delete or "fix" past data.
- **Cron-friendly.** All inputs gathered up-front; if missing, exit
  with a single error.
- **Respect per-client vocabulary.** Use the rendered stage label
  (`kpis.precali_label` / `cuali_label` / `demo_label` / `won_label`)
  in commentary and DASHBOARD-NOTES.md, never the slot key. A note
  saying "pre-cualificados doubled" is wrong on a SaaSCo dashboard
  even when `total_precali` (internal alias for demos) is what doubled.
- **Don't widen SaaSCo-only behaviour silently.** The `client.id === "saasco"` gates in the build script are intentional. If a different client report looks "off" because it includes offline contacts or has duplicate `linkedin` rows, that is its current expected behaviour. Promote to config before changing it.

## Recently added (rebuild a snapshot to populate)

These shipped after older snapshots were saved. An existing Postgres snapshot **won't** show them until you re-run build + save — the components fall back gracefully when the field is absent, so a stale snapshot looks "missing the feature", not broken.

- **Cohort retention triangle** (`cohort_matrix`, V5). Monthly-cohort × monthly-offset Lead→Pre-cualificado grid with a volume/% toggle, rendered by `LeadGenCoDashboard.tsx` as `CohortTriangle`. Built by `scripts/lib/cohort-matrix.ts` for any client whose prequalified marker has a `date_property` + a `property_equals` flag (LeadGenCo: `meeting_date_last` + `lead_precualificado`). Offset = calendar months from `createdate` to the precali date. `months_elapsed` per row drives right-censoring (greyed cells). Source of truth for the precali date is the marker's `date_property`, NOT a derived/aggregate field — same basis as `scripts/leadgenco-conversion-lag.ts`.

## Editing the dashboard-app components (not this skill's job, but read first)

This skill is orchestration-only. When a task actually requires editing `dashboard-app/components/*` or `lib/rollup.ts` (a separate dev session), the non-obvious contracts live in **CLAUDE.md → Dashboard pipeline → Cross-cutting filter rule** and the gotchas list. The two that bite hardest:

1. **Funnel rows carry no source/campaign label.** Filtering a source narrows spend but NOT the label-less funnel unless you re-aggregate via `deriveFilteredFunnel(funnelTotal, sourcesDaily, campaignsDaily, controls.sources, controls.campaigns)`. Skipping it gives `CPL = filtered_spend / total_leads`. Apply in all three components, feed to `rollupFunnel` + `computeKpis`.
2. **Tables under a granularity section must bucket by granularity** (`computeSpendTable`), never a hardcoded month.

## Known limitations (Phase B candidates)

The current pipeline doesn't yet handle these — flag in `DASHBOARD-NOTES.md` as limitations rather than hand-rolling:

- **MQL / SQL stages** without explicit `pipeline.stage_markers[]` entries. HubSpot's `lifecyclestage = "marketingqualifiedlead"` and `"salesqualifiedlead"` are not auto-detected.
- **Won amount (€)** aggregation for contact-centred pipelines. The `won` count works (via `customer` lifecyclestage marker); `revenue` is on associated deals only.
- **Calls metric.** `Call Count` / `num_contacted_notes` not surfaced. Reference dashboards (e.g. SaaSCo's Looker) treat Calls as a top-strip KPI alongside Leads / Demos.
- **Custom dimensions** beyond `utm_source` / `utm_campaign`: `web_source` (lead-magnet origin), `contact_owner`, `tipo_lead` (Cliente / Partner). Not exposed by `getHubSpotSourceAttribution`.
- **Partner exclusion** at funnel level. SaaSCo's reference dashboard hides `tipo_lead = "Partner"` from the leads-by-channel view.
- **Prior-year overlay** on totals charts.
- **Monthly budget goal vs actual + EOM projection.** Currently only actual spend is rendered.

## Sibling tabs + refreshing everything

This skill builds the **funnel/performance** tab only (which also carries the EOM `forecast` block — `scripts/lib/forecast.ts`). The dashboard-app has three more decoupled tabs, each with its own Postgres table + build/save scripts + cadence (same pattern, separate pipelines):

| Tab | Route | Table | Build / save scripts |
|---|---|---|---|
| Funnel / performance | `/[client]` | `dashboard_snapshots` | `build/save-dashboard-snapshot.ts` |
| Website behaviour | `/[client]/website` | `website_snapshots` | `build/save-website-snapshot.ts` |
| Creative fatigue | `/[client]/creative` | `creative_snapshots` | `build/save-creative-snapshot.ts` |
| Conversion gap | `/[client]/reconciliation` | `reconciliation_snapshots` | `build/save-reconciliation-snapshot.ts` |

To rebuild **all four at once** from the terminal: `./scripts/refresh-dashboard.sh <client>` (funnel 53wk, website 90d, creative 30d, reconciliation 30d; `WEB_DAYS`/`CRE_DAYS`/`REC_DAYS` overridable; each tab independent — one failing doesn't abort the rest; best-effort `schema.sql` apply when psql + `DATABASE_URL` are present).

New tables must exist in Neon before first save — `psql "$DATABASE_URL" -f dashboard-app/db/schema.sql` (idempotent) or paste the `create table` block in the Neon SQL editor. **Builds run MCP-side (local), never on Vercel** — the parent adapter graph busts Vercel's function size limit and the service layer isn't bundled there.

## Architecture (for reference)

```
.claude/skills/dashboard-builder/SKILL.md         (this file — orchestration)
scripts/build-dashboard-snapshot.ts               (canonical fetch + aggregate)
  └── client.id === "saasco" → toSaaSCoShape() (rename precali→demos, drop cuali)
scripts/save-dashboard-snapshot.ts                (Postgres insert)
dashboard-app/                                    (Next.js viewer, deployed to Vercel)
├── components/LeadGenCoDashboard.tsx                 (legacy hardcoded labels)
├── components/SaaSCoDashboard.tsx               (SaaSCoData → adapter → rollup)
├── components/Dashboard.tsx                      (generic, label-driven)
├── app/[client]/page.tsx                         (routes by slug)
└── reads dashboard_snapshots table at view time
└── rolls up daily → user-selected granularity
└── filters by date range / sources / campaigns
```

Two shared contracts between the build script and the dashboard-app:

1. **Legacy shape** — `DashboardData` in `dashboard-app/lib/types.ts` (`funnel_daily`, `sources_daily`, `campaigns_daily`, plus `kpis` with `total_precali`/`total_cuali` and `sources` for the default-view fast path, and optional `cohort_matrix` for the retention triangle). Used by LeadGenCo + every generic client.
2. **SaaSCo shape** — `SaaSCoData` in the same file (`total_demos`/`cp_demo`/`pct_demos`/`demo_label`, no cuali fields). Emitted only when `client.id === "saasco"`.

When either contract changes, both sides update in lockstep. The SaaSCo adapter `saascoToGeneric` inside `SaaSCoDashboard.tsx` is the integration seam — keep it pure and small so future renames are surgical.
