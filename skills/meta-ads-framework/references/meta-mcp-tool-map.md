# Meta tooling map — the two-server contract

Two MCP servers cover Meta here and neither replaces the other. Every skill in
this pack must pick the correct source per job. Guessing produces silently wrong
numbers, not errors.

| Server | Role |
|---|---|
| `mcp-paid-media` | The self-hosted AIO server. Owns the **client registry**, the **normalised funnel metrics**, the **creative verdicts**, and every **cross-source** check (CRM, GA4). |
| `meta-mcp` | Meta's official server. Owns **platform truth**: account configuration, delivery-blocking errors, dataset/EMQ health, activity log, opportunity score, auction rankings, ad previews, experiments, and all **writes**. |

---

## Ownership table

| Job | Use | Never use |
|---|---|---|
| Resolve a client to an ad account | `list_clients`, `get_client_context` | — |
| Campaign / ad set / ad performance with funnel rungs | `get_meta_campaign_performance`, `get_meta_adset_performance`, `get_meta_ad_performance` | `ads_get_ad_entities` for `link_ctr` / `hook_rate` / `hold_rate` / `lpv_rate` — it returns raw Graph fields and the derivation is where CTR definitions drift |
| Entity configuration (status, budget mode, optimisation goal, targeting, attribution spec) | `ads_get_ad_entities` | the AIO server — it reports performance, not configuration |
| Kill / hold / scale verdict, fatigue trend | `get_creative_verdicts` | any recomputation, on either server |
| Delivery-blocking errors, disapprovals | `ads_get_errors` | — |
| Pixel / dataset health, EMQ, browser-vs-server volumes | `ads_get_datasets`, `ads_get_dataset_details`, `ads_get_dataset_quality`, `ads_get_dataset_stats` | inferring EMQ from creative metadata |
| Change log / who changed what | `get_meta_change_history` (primary — it tags events with driver-map nodes), `ads_account_get_activity_logs` (corroboration) | — |
| Account Opportunity Score | `ads_get_opportunity_score` or `get_meta_opportunity_score` | — (either is fine; do not report both as independent evidence) |
| Auction rankings | `get_meta_auction_rankings` or `ads_insights_auction_ranking_benchmarks` | — |
| Anomaly triage | `get_meta_anomaly_signal` (rolling-baseline Z-score, returns severity) or `ads_insights_anomaly_signal` | — |
| Creative metadata and assets | `get_meta_creative_metadata`, `get_meta_creative_assets_enriched` | — |
| Rendered ad preview | `ads_get_ad_preview` | — |
| CRM cross-check | `get_hubspot_funnel`, `get_hubspot_source_attribution`, `get_hubspot_deals` | — |
| GA4 cross-check | `get_ga_channel_performance`, `get_ga_events` | — |
| Hour-of-day / day-of-week | `get_meta_hourly_performance` | `meta-mcp` — it has no hourly breakdown tool |
| Writes (create / update / activate) | `meta-mcp` write tools only | the AIO server — it is read-only |

---

## `meta-mcp` call conventions

These are not optional and are the most common source of failed calls.

1. **`ad_account_id`, not `client_id`.** Numeric, **no `act_` prefix**. Resolve
   it first via `get_client_context`. A skill that accepts a `client_id` must do
   this resolution before its first `meta-mcp` call, and must fail fast if the
   registry has no ad account on file.

2. **`client_conversation_id` on every call.** One 20-character random
   alphanumeric ID, generated on the **first** `meta-mcp` call of the session and
   reused verbatim on every subsequent one — including across parallel fetches
   and after the topic changes. Never derive it from an account, campaign or
   user ID.

3. **Dates are `date_preset` XOR `date_from` + `date_to`.** They are mutually
   exclusive. `date_preset` accepts only its fixed enum (`last_7d`, `last_14d`,
   `last_28d`, `last_30d`, `last_week`, `last_month`, `this_month`, `lifetime`,
   …) — no abbreviations, no inferred variants. For anything that is not an
   exact enum match, use the explicit `date_from`/`date_to` pair in `YYYY-MM-DD`.
   Dates are interpreted in the **advertiser's** timezone.

4. **`ads_insights_performance_trend` takes no date range at all.** It analyses
   full available history. Do not pass `date_preset`, `date_from` or `date_to`.
   For a bounded window use `ads_get_ad_entities` instead.

5. **`analysis_level` requires one call per level.** Never combine
   `CAMPAIGN`, `ADSET` and `AD` in a single call, and never pass a level a given
   tool does not support — unsupported levels return empty results with no
   error, which reads as "nothing wrong".

6. **Several `meta-mcp` tools are connector-gated.** In a fresh session they may
   require the user to select the connector before they can be called. Treat a
   gate as a prompt to the operator, not as a data absence.

---

## Failure semantics

Silent-empty is the dominant failure mode across both servers, and it always
flatters the account.

- An empty result is **not** a pass. Distinguish "checked, clean" from "could
  not check" in every report, by name.
- Paginated artifact reads must be exhausted before any aggregation. A partial
  page understates spend and overstates efficiency.
- Before writing "nothing changed", read `coverage.retention_boundary_suspected`
  from the change-history response. The activity log stops at an undocumented
  horizon and returns an identical empty page either way.
- If any fetch was incomplete, stop and say so. Truncated data flatters CPA.

---

## Write posture (v1)

Write tools exist on `meta-mcp` and are permitted to be **drafted**, never
executed, in this version.

- Entities are created `PAUSED` by design. `ads_activate_entity` is the only
  thing that makes them live.
- **No skill in this pack calls `ads_activate_entity`.** Not after confirmation,
  not on request. Activation is a human action in Ads Manager.
- A write-capable skill's deliverable is a **change proposal**: the exact tool,
  the exact arguments, the expected effect, and the rollback. The operator
  executes it.
- Budget changes are always an escalation under the action boundary in
  `paid-media-diagnostics.md` §8, regardless of how confident the analysis is.
