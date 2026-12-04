/**
 * Creative Scaling Map — Poisson spend-vs-CPA confidence bands.
 *
 * Reproduces the "kill line / scale line" model from Curtis Howland's viral
 * Meta scatter tool. Each ad is a point (cumulative spend, CPA). Two curves
 * split the plane into KILL / WAIT / SCALE zones.
 *
 *   λ = spend / target_cpa      (expected conversions if the true CPA = target)
 *   α = 1 − confidence          (tail probability, e.g. 0.10 for 90%)
 *
 *   kill boundary  : killN  where P(X ≤ killN  | λ) = α   → CPA_kill  = spend/killN
 *                    (so few conversions it's α-unlikely under target ⇒ true CPA worse ⇒ cut)
 *   scale boundary : scaleN where P(X ≥ scaleN | λ) = α   → CPA_scale = spend/scaleN
 *                    (so many conversions it's α-unlikely under target ⇒ true CPA better ⇒ scale)
 *
 * Uses EXACT Poisson (continuous, via the regularized incomplete gamma function)
 * rather than the Gaussian √λ approximation — the two agree for large λ but the
 * exact form matches the published table at small λ too. Poisson CDF identity:
 *   P(X ≤ k; λ) = Q(k+1, λ)   (regularized upper incomplete gamma)
 *
 * Pure module — no I/O, no deps.
 */

export type ScalingZone = "kill" | "wait" | "scale";

export interface CurvePoint {
  spend: number;
  kill_cpa: number; // Infinity when spend too low to ever kill
  scale_cpa: number;
}

export interface AdScalingResult {
  spend: number;
  conversions: number;
  cpa: number; // Infinity when conversions === 0
  zone: ScalingZone;
  kill_cpa: number;
  scale_cpa: number;
}

// ── Incomplete gamma (Numerical Recipes: gser / gcf) ──────────────────────────

const EPS = 1e-12;
const ITMAX = 300;

/** ln Γ(x) — Lanczos approximation. */
function logGamma(x: number): number {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x;
  const tmp = x + 5.5 - (x + 0.5) * Math.log(x + 5.5);
  let ser = 1.000000000190015;
  for (let j = 0; j < 6; j += 1) {
    y += 1;
    ser += c[j]! / y;
  }
  return -tmp + Math.log((2.5066282746310005 * ser) / x);
}

/** Regularized lower incomplete gamma P(a,x) via series (good for x < a+1). */
function gammaPSeries(a: number, x: number): number {
  if (x <= 0) return 0;
  let ap = a;
  let sum = 1 / a;
  let del = sum;
  for (let n = 0; n < ITMAX; n += 1) {
    ap += 1;
    del *= x / ap;
    sum += del;
    if (Math.abs(del) < Math.abs(sum) * EPS) break;
  }
  return sum * Math.exp(-x + a * Math.log(x) - logGamma(a));
}

/** Regularized upper incomplete gamma Q(a,x) via continued fraction (good for x ≥ a+1). */
function gammaQCf(a: number, x: number): number {
  const FPMIN = 1e-300;
  let b = x + 1 - a;
  let c = 1 / FPMIN;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i <= ITMAX; i += 1) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = b + an / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return Math.exp(-x + a * Math.log(x) - logGamma(a)) * h;
}

/** Regularized lower incomplete gamma P(a,x) = γ(a,x)/Γ(a). */
export function gammaP(a: number, x: number): number {
  if (x < 0 || a <= 0) return NaN;
  if (x === 0) return 0;
  if (x < a + 1) return gammaPSeries(a, x);
  return 1 - gammaQCf(a, x);
}

/** Regularized upper incomplete gamma Q(a,x) = Γ(a,x)/Γ(a). */
export function gammaQ(a: number, x: number): number {
  return 1 - gammaP(a, x);
}

/** Poisson CDF P(X ≤ k | λ) for continuous k, via Q(k+1, λ). */
export function poissonCdf(k: number, lambda: number): number {
  if (k < 0) return 0;
  return gammaQ(k + 1, lambda);
}

/** Poisson upper tail P(X ≥ k | λ) for continuous k = P(k, λ). */
export function poissonSf(k: number, lambda: number): number {
  if (k <= 0) return 1;
  return gammaP(k, lambda);
}

// ── Bisection for the two tail quantiles ──────────────────────────────────────

function bisect(f: (n: number) => number, lo: number, hi: number): number {
  let a = lo;
  let b = hi;
  for (let i = 0; i < 200; i += 1) {
    const m = (a + b) / 2;
    if (f(m) > 0) b = m;
    else a = m;
    if (b - a < 1e-9) break;
  }
  return (a + b) / 2;
}

/** Largest n with P(X ≤ n | λ) = α. Returns ≤0 when spend too low to ever kill. */
export function killConversions(lambda: number, alpha: number): number {
  // P(X≤0)=e^-λ ; if already ≥ α, no kill boundary exists (spend too low).
  if (poissonCdf(0, lambda) >= alpha) return 0;
  // poissonCdf increases in n; find root of poissonCdf(n)-α on [0, λ].
  return bisect((n) => poissonCdf(n, lambda) - alpha, 0, lambda);
}

/** Smallest n with P(X ≥ n | λ) = α. */
export function scaleConversions(lambda: number, alpha: number): number {
  // poissonSf decreases in n; find root of α - poissonSf(n) on [λ, λ + margin].
  const hi = lambda + 10 * Math.sqrt(lambda) + 20;
  return bisect((n) => alpha - poissonSf(n, lambda), lambda, hi);
}

// ── Public API ────────────────────────────────────────────────────────────────

/** Kill/scale CPA thresholds at a given cumulative spend. */
export function curveAt(spend: number, targetCpa: number, alpha: number): CurvePoint {
  const lambda = spend / targetCpa;
  const killN = killConversions(lambda, alpha);
  const scaleN = scaleConversions(lambda, alpha);
  return {
    spend,
    kill_cpa: killN > 0 ? spend / killN : Infinity,
    scale_cpa: spend / scaleN,
  };
}

/** Classify a single ad given its cumulative spend + conversions. */
export function classifyAd(
  spend: number,
  conversions: number,
  targetCpa: number,
  alpha: number
): AdScalingResult {
  const lambda = spend / targetCpa;
  const killN = killConversions(lambda, alpha);
  const scaleN = scaleConversions(lambda, alpha);
  const cpa = conversions > 0 ? spend / conversions : Infinity;

  let zone: ScalingZone;
  if (killN > 0 && conversions <= killN) zone = "kill";
  else if (conversions >= scaleN) zone = "scale";
  else zone = "wait";

  return {
    spend,
    conversions,
    cpa,
    zone,
    kill_cpa: killN > 0 ? spend / killN : Infinity,
    scale_cpa: spend / scaleN,
  };
}

export interface ZoneSummary {
  kill: number;
  wait: number;
  scale: number;
  kill_spend: number;
  scale_spend: number;
  wait_spend: number;
}

export function summarize(ads: readonly AdScalingResult[]): ZoneSummary {
  return ads.reduce<ZoneSummary>(
    (acc, a) => ({
      kill: acc.kill + (a.zone === "kill" ? 1 : 0),
      wait: acc.wait + (a.zone === "wait" ? 1 : 0),
      scale: acc.scale + (a.zone === "scale" ? 1 : 0),
      kill_spend: acc.kill_spend + (a.zone === "kill" ? a.spend : 0),
      scale_spend: acc.scale_spend + (a.zone === "scale" ? a.spend : 0),
      wait_spend: acc.wait_spend + (a.zone === "wait" ? a.spend : 0),
    }),
    { kill: 0, wait: 0, scale: 0, kill_spend: 0, scale_spend: 0, wait_spend: 0 }
  );
}
