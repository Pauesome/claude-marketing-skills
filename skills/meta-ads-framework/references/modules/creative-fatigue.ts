/**
 * Creative-fatigue detection — pure functions, no I/O.
 *
 * Fatigue = a creative's click-through rate decaying as the audience tires of
 * it. We measure it from the per-ad daily CTR series: weighted CTR over the
 * most recent 7 days vs the 7 days before that. A material drop, on enough
 * impressions to be significant, flags the ad for refresh.
 *
 * Frequency (impressions/reach) is the textbook fatigue driver but neither
 * Meta nor TikTok expose it per-ad-per-day here, so CTR decline is the
 * primary signal. TikTok additionally carries a 2-second hold rate
 * (video_watched_2s / impressions) — a leading fatigue indicator for video,
 * surfaced alongside CTR but not used in the verdict.
 */

export type FatigueStatus = "fatigued" | "watch" | "healthy" | "insufficient";

/** Tunables. CTR decline thresholds are fraction-of-prior, not absolute pp. */
export const FATIGUE = {
  /** Days in each comparison half. */
  HALF_DAYS: 7,
  /** ≥ this fractional CTR drop (prior→recent) = fatigued. */
  FATIGUED_DECLINE: 0.2,
  /** ≥ this (but below fatigued) = watch. */
  WATCH_DECLINE: 0.1,
  /** Each half needs ≥ this many impressions for the verdict to be trusted. */
  MIN_IMPRESSIONS_PER_HALF: 500,
} as const;

export interface CreativeDailyPoint {
  date: string;
  impressions: number;
  ctr: number;
  spend: number;
  /** TikTok only: 2-second video hold rate (watched_2s / impressions). */
  hold_rate?: number;
}

export interface CreativeFatigue {
  status: FatigueStatus;
  /** Weighted CTR over the most recent HALF_DAYS. */
  ctr_recent: number | null;
  /** Weighted CTR over the HALF_DAYS before that. */
  ctr_prior: number | null;
  /** (prior − recent) / prior. Positive = declining. */
  decline_pct: number | null;
  impressions_recent: number;
  impressions_prior: number;
}

/** Impression-weighted CTR across a set of daily points. */
function weightedCtr(points: CreativeDailyPoint[]): { ctr: number | null; impressions: number } {
  let impressions = 0;
  let clicks = 0;
  for (const p of points) {
    impressions += p.impressions;
    clicks += p.ctr * p.impressions; // ctr = clicks / impressions
  }
  return { ctr: impressions > 0 ? clicks / impressions : null, impressions };
}

/**
 * Compute the fatigue verdict from a daily series and the window's last day.
 * `maxDate` anchors the "recent" half so a stale snapshot still splits the
 * window correctly (we don't assume the series ends today).
 */
export function computeFatigue(daily: CreativeDailyPoint[], maxDate: string): CreativeFatigue {
  const end = new Date(`${maxDate.substring(0, 10)}T00:00:00Z`);
  const dayMs = 86_400_000;
  const recentStart = new Date(end.getTime() - (FATIGUE.HALF_DAYS - 1) * dayMs);
  const priorStart = new Date(recentStart.getTime() - FATIGUE.HALF_DAYS * dayMs);

  const recentStartISO = recentStart.toISOString().substring(0, 10);
  const priorStartISO = priorStart.toISOString().substring(0, 10);

  const recent = daily.filter((p) => p.date >= recentStartISO);
  const prior = daily.filter((p) => p.date >= priorStartISO && p.date < recentStartISO);

  const r = weightedCtr(recent);
  const p = weightedCtr(prior);

  const enough =
    r.impressions >= FATIGUE.MIN_IMPRESSIONS_PER_HALF &&
    p.impressions >= FATIGUE.MIN_IMPRESSIONS_PER_HALF;

  let decline: number | null = null;
  let status: FatigueStatus = "insufficient";
  if (enough && r.ctr != null && p.ctr != null && p.ctr > 0) {
    decline = (p.ctr - r.ctr) / p.ctr;
    if (decline >= FATIGUE.FATIGUED_DECLINE) status = "fatigued";
    else if (decline >= FATIGUE.WATCH_DECLINE) status = "watch";
    else status = "healthy";
  }

  return {
    status,
    ctr_recent: r.ctr,
    ctr_prior: p.ctr,
    decline_pct: decline,
    impressions_recent: r.impressions,
    impressions_prior: p.impressions,
  };
}

/** Severity rank for sorting the refresh-priority list (fatigued first). */
export function fatigueRank(status: FatigueStatus): number {
  switch (status) {
    case "fatigued":
      return 0;
    case "watch":
      return 1;
    case "healthy":
      return 2;
    case "insufficient":
      return 3;
  }
}
