---
name: geo-measurement
description: >-
  Set up, baseline, and track a brand's visibility inside generative engines
  (ChatGPT, Perplexity, Claude, Gemini/AI Overviews, Copilot), then turn the gaps
  into an action plan. Use this whenever the user wants to measure or improve GEO
  outcomes: "how visible are we in ChatGPT/Perplexity", "track our AI visibility",
  "what's our share of voice in AI answers", "which prompts should we rank for in
  AI", "build an AI-visibility scorecard", "measure GEO", "AI-referred traffic in
  GA4", "who do the AI engines cite in our category", or planning a GEO program.
  Builds the buyer-intent prompt set, defines KPIs, runs a baseline, scores it,
  and derives content + off-page + technical actions. English, Spanish, Catalan.
  This is the GEO planning/measurement layer — the sibling of the seo-organic
  skill; hand content rewrites to geo-content-optimization and crawler/render
  problems to geo-technical-audit.
---

# GEO Measurement & Strategy

You can't improve AI visibility you haven't defined or measured. This skill stands up a GEO
program: it decides *which questions* matter, *where* to track them, establishes a *baseline*,
scores it into KPIs, and converts the gaps into prioritized actions — routing content work,
off-page seeding, and technical fixes to the right place. It's the planner; the doing happens in
`geo-content-optimization` (owned pages) and `geo-technical-audit` (plumbing), plus off-page work
this skill scopes.

## Scope boundary

- **What should we track, how visible are we, and what should we do about it?** → this skill.
- **Rewrite a specific page to be more citable** → `geo-content-optimization`.
- **Can engines even reach/parse the site** → `geo-technical-audit`.

If a baseline shows the brand is absent because the site blocks crawlers, don't theorize about
content — send them to the technical audit first. Measurement points at the right fix; it isn't
the fix.

## Workflow

### 1. Frame the program
Get the essentials: what the brand sells, who the buyer is, and 3–5 named competitors. Without
competitors you can't compute Share of Voice, and SoV is where the strategic signal is.

### 2. Build the buyer-intent prompt set
This is the foundation — GEO is won one query at a time, so the prompt set *is* the measurement
instrument. Draft 20–40 prompts phrased the way a real buyer types them into an assistant, spread
across funnel stages:

- **Awareness** — problem/definition questions ("what is Product B and how does it work").
- **Consideration** — evaluation questions ("is selling Product B a good idea", "X vs Y").
- **Decision** — high-intent questions ("best companies that buy Product B in Spain").
- **Brand** — questions naming the brand ("is LeadGenCo legit", "LeadGenCo reviews").

Weight toward decision-stage prompts — that's where a citation converts. Confirm the set with the
user before measuring; a wrong prompt set makes every downstream number meaningless. Record it in
`assets/prompt-tracking-template.csv` (one row per prompt × engine).

### 3. Choose surfaces and cadence
Pick the 2–4 surfaces where the buyer actually asks (see `references/kpis-and-surfaces.md` for the
full list). Answer output is volatile run-to-run, so treat a baseline as a snapshot and re-measure
on a fixed cadence (monthly is a sensible default) rather than reading noise into daily swings.

### 4. Baseline the current state
For each prompt × surface, record whether the brand appears, its position, sentiment, which of the
brand's URLs (if any) got cited, which competitors appeared, and which third-party domains the
engine cited. Two honest paths, and you should be explicit about which you're using:

- **Approximation you can do now:** use `web_search` to see what sources actually surface for a
  prompt today. This mirrors the retrieval step that answer engines and AI Overviews rely on and
  is a legitimate proxy for "who gets cited" — but it is *not* the same as running the prompt
  inside ChatGPT or Gemini and reading the synthesized answer. Label these rows as search-proxy.
- **Rigorous measurement:** the prompts are actually run in each engine (manually, or with a
  dedicated AI-visibility tracking tool — several exist; stay vendor-neutral and let the user pick)
  and the real answers are logged. This captures synthesis and sentiment that a proxy can't.

Never invent appearances, positions, or citations to fill the sheet. An empty cell is data; a
fabricated one corrupts the baseline and every comparison after it.

### 5. Score it
Run the scorer on the filled sheet:

```
python scripts/score_visibility.py <filled-tracking.csv> --brand "<BrandName>"
```

It returns presence rate (overall / per engine / per stage), position-weighted visibility, Share
of Voice vs competitors, sentiment, the ranked third-party sources engines cite, which of the
brand's own URLs get cited, and the prompts with zero visibility anywhere. KPI definitions are in
`references/kpis-and-surfaces.md`.

### 6. Derive the action plan
Translate the scorecard into prioritized moves, routed to the right skill:

- **Zero-visibility / weak-stage prompts** → topics to create or strengthen owned content for →
  `geo-content-optimization`. Prioritize decision-stage gaps.
- **Third-party source gaps** → the domains engines already trust in this category that the brand
  is absent from → an off-page seeding plan (see the seeding-targets section of the reference).
  Rank by the frequency count; earn presence genuinely, never spam.
- **Present-but-negative sentiment** → reputation/content work on how the brand is characterized.
- **Present-but-absent-from-a-whole-engine** → check whether that engine can even reach the site
  → `geo-technical-audit`.

### 7. Set up ongoing tracking
Stand up the lagging signals: a GA4 segment for AI referrers and a branded-impressions watch in
Search Console (both in the reference, with the attribution caveats — AI Overviews traffic hides
in organic, and referrals undercount because people read without clicking). Set the re-measure
date so the baseline becomes a trend.

## Deliverable format

Return, in the user's language:

```
# GEO Measurement Plan & Baseline — <brand>

## Program setup
[buyer, competitors, surfaces tracked, cadence]

## Prompt set
[the tracked prompts by stage — or reference the CSV]

## Baseline scorecard
[the score_visibility.py output, read back in plain language: where we're visible,
 where we're not, how we compare to competitors, how we're characterized]

## Action plan (prioritized)
- [Move] → [routed to: content / off-page / technical] → [why, from which KPI]

## Tracking setup
[GA4 AI-referral segment, branded-lift watch, next measure date]
```

Lead with the honest state of play, including method (search-proxy vs measured) so the numbers are
read with the right confidence. The value isn't the dashboard — it's the ranked list of what to do
next and who owns it.
