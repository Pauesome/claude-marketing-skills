/**
 * Creative Scaling Map builder — fetches per-ad platform performance (Meta +
 * TikTok), aggregates to cumulative spend + conversions per ad over the window,
 * and classifies each into KILL / WAIT / SCALE via the Poisson bands.
 *
 * Platform-reported conversions only — no CRM / HubSpot. Shared by the PoC
 * runner and the creative-snapshot builder so both emit the same block.
 */

import type { ClientConfig } from "../schemas/client.schema.js";
import { getMetaAdPerformance } from "../services/meta-creative.service.js";
import { classifyAd, curveAt, summarize, type ScalingZone, type ZoneSummary } from "./creative-scaling.js";

export type ScalingPlatform = "meta_ads" | "tiktok_ads";

export interface ScalingMapAd {
  platform: ScalingPlatform;
  ad_id: string;
  ad_name: string;
  campaign_name: string;
  spend: number;
  conversions: number;
  cpa: number | null; // null when conversions === 0
  zone: ScalingZone;
  kill_cpa: number | null; // null when spend too low to ever kill
  scale_cpa: number;
}

export interface ScalingCurvePoint {
  spend: number;
  kill_cpa: number | null;
  scale_cpa: number;
}

export interface ScalingMapBlock {
  conversion_basis: "platform"; // platform-reported conversions (Meta/TikTok), not CRM
  platforms: ScalingPlatform[];
  active_only: boolean; // true → only currently-active ads (adset + campaign also active)
  target_cpa: number;
  target_source: "set" | "blended";
  confidence: number;
  alpha: number;
  window: { start: string; end: string };
  totals: { spend: number; conversions: number; blended_cpa: number };
  summary: ZoneSummary;
  ads: ScalingMapAd[];
  curve: ScalingCurvePoint[]; // log-spaced kill/scale thresholds for plotting
  generated_at: string | null; // stamped by caller (Date unavailable in some contexts)
}

export interface BuildScalingMapOptions {
  start: string;
  end: string;
  targetCpa?: number; // omit → blended CPA of the window
  confidence?: number; // default 0.90
  limit?: number; // ad-day rows per fetch, default 500
  generatedAt?: string; // ISO timestamp, stamped by caller
  onWarn?: (msg: string) => void; // non-fatal per-platform issues
  activeOnly?: boolean; // default true — only ads whose adset + campaign are also active
}

interface AdAgg {
  platform: ScalingPlatform;
  ad_id: string;
  ad_name: string;
  campaign_name: string;
  spend: number;
  conversions: number;
}

const finiteOrNull = (n: number): number | null => (Number.isFinite(n) ? n : null);

/** Log-spaced spend grid → kill/scale CPA curve for the scatter overlay. */
function buildCurve(minSpend: number, maxSpend: number, target: number, alpha: number): ScalingCurvePoint[] {
  const lo = Math.max(10, minSpend);
  const hi = Math.max(lo * 10, maxSpend * 1.2);
  const steps = 40;
  const points: ScalingCurvePoint[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const spend = lo * Math.pow(hi / lo, i / steps);
    const c = curveAt(spend, target, alpha);
    points.push({ spend, kill_cpa: finiteOrNull(c.kill_cpa), scale_cpa: c.scale_cpa });
  }
  return points;
}

/** Per-platform daily ad row both fetchers reduce to. */
interface PlatformAdRow {
  platform: ScalingPlatform;
  ad_id: string;
  ad_name: string;
  campaign_name: string;
  spend: number;
  conversions: number;
}

async function fetchPlatformRows(client: ClientConfig, opts: BuildScalingMapOptions, limit: number): Promise<PlatformAdRow[]> {
  const rows: PlatformAdRow[] = [];
  // Meta: ad.effective_status ACTIVE ⇒ ad + adset + campaign all active.
  const statuses = opts.activeOnly === false ? undefined : (["ACTIVE"] as const);

  // TikTok removed from the creative tab (not used). Restore from git if it
  // returns — buildScalingMap stays multi-platform-ready.
  if (client.meta_ads) {
    try {
      const perf = await getMetaAdPerformance(
        { client_id: client.id, date_range_start: opts.start, date_range_end: opts.end, limit, statuses: statuses ? [...statuses] : undefined },
        client
      );
      for (const a of perf.ads) {
        rows.push({ platform: "meta_ads", ad_id: a.ad_id, ad_name: a.ad_name, campaign_name: a.campaign_name, spend: a.spend, conversions: a.conversions });
      }
    } catch (e: unknown) {
      opts.onWarn?.(`scaling map — Meta fetch failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  return rows;
}

export async function buildScalingMap(client: ClientConfig, opts: BuildScalingMapOptions): Promise<ScalingMapBlock> {
  const confidence = opts.confidence ?? 0.9;
  const alpha = 1 - confidence;
  const limit = opts.limit ?? 500;

  const rows = await fetchPlatformRows(client, opts, limit);

  // Aggregate daily ad rows → cumulative per ad over the window (keyed by
  // platform + ad_id so IDs never collide across platforms).
  const byAd = new Map<string, AdAgg>();
  for (const ad of rows) {
    const key = `${ad.platform}:${ad.ad_id}`;
    const cur = byAd.get(key) ?? {
      platform: ad.platform,
      ad_id: ad.ad_id,
      ad_name: ad.ad_name,
      campaign_name: ad.campaign_name,
      spend: 0,
      conversions: 0,
    };
    cur.spend += ad.spend;
    cur.conversions += ad.conversions;
    byAd.set(key, cur);
  }

  const aggs = [...byAd.values()];
  const platforms = [...new Set(aggs.map((a) => a.platform))];
  const totalSpend = aggs.reduce((s, a) => s + a.spend, 0);
  const totalConv = aggs.reduce((s, a) => s + a.conversions, 0);
  const blendedCpa = totalConv > 0 ? totalSpend / totalConv : 0;
  const targetCpa = opts.targetCpa ?? blendedCpa;

  const ads: ScalingMapAd[] = aggs
    .map((a) => {
      const r = classifyAd(a.spend, a.conversions, targetCpa, alpha);
      return {
        platform: a.platform,
        ad_id: a.ad_id,
        ad_name: a.ad_name,
        campaign_name: a.campaign_name,
        spend: a.spend,
        conversions: a.conversions,
        cpa: finiteOrNull(r.cpa),
        zone: r.zone,
        kill_cpa: finiteOrNull(r.kill_cpa),
        scale_cpa: r.scale_cpa,
      };
    })
    .sort((x, y) => y.spend - x.spend);

  const summary = summarize(
    ads.map((a) => ({
      spend: a.spend,
      conversions: a.conversions,
      cpa: a.cpa ?? Infinity,
      zone: a.zone,
      kill_cpa: a.kill_cpa ?? Infinity,
      scale_cpa: a.scale_cpa,
    }))
  );

  const spends = ads.map((a) => a.spend);
  const curve = buildCurve(
    spends.length ? Math.min(...spends) : 10,
    spends.length ? Math.max(...spends) : 1000,
    targetCpa,
    alpha
  );

  return {
    conversion_basis: "platform",
    platforms,
    active_only: opts.activeOnly !== false,
    target_cpa: targetCpa,
    target_source: opts.targetCpa != null ? "set" : "blended",
    confidence,
    alpha,
    window: { start: opts.start, end: opts.end },
    totals: { spend: totalSpend, conversions: totalConv, blended_cpa: blendedCpa },
    summary,
    ads,
    curve,
    generated_at: opts.generatedAt ?? null,
  };
}
