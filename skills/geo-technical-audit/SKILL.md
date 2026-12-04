---
name: geo-technical-audit
description: >-
  Audit whether generative engines (ChatGPT, Perplexity, Claude, Gemini/AI
  Overviews, Copilot) can technically reach, crawl, and parse a website's content
  — the prerequisite for being cited. Use this whenever the user wants a technical
  GEO/AI-SEO check: "why isn't AI finding our site", "are we blocking ChatGPT/
  Perplexity crawlers", "check our robots.txt for AI bots", "do we have llms.txt",
  "is our content server-rendered for AI", "audit our site for AI visibility",
  "AI crawler access", or reports being invisible in AI answers despite good
  content. Covers robots.txt + CDN/WAF crawler access, JS-rendering, schema.org,
  llms.txt, canonicalization, sitemaps, and indexability. Works on any live domain
  in English, Spanish, and Catalan. This is the technical layer; for rewriting the
  content itself to earn citations use geo-content-optimization, and for tracking
  AI visibility over time use geo-measurement.
---

# GEO Technical Audit

Before a generative engine can cite a page, it has to (1) be allowed to fetch it, (2) actually
receive the content in the HTML it gets back, and (3) understand what the page is about. Most
"we're invisible in AI" problems are a failure at step 1 or 2, not a content problem. This
skill checks the technical layer and returns a prioritized fix list, separating things that
*break* AI visibility from things that merely *limit* it.

## Scope boundary

- **Can engines reach and parse the site?** → this skill.
- **Is the content itself worth citing once reached?** → `geo-content-optimization`.
- **How visible are we in AI answers, tracked over time?** → `geo-measurement`.

If the user's real problem is that their content is weak rather than unreachable, say so and
point them to the content skill — don't over-fix the plumbing when the water's the issue.

## What you need from the user

The domain, plus 2–4 representative content URLs (a blog post, a product/service page, a docs
page) so the render/schema checks reflect real templates, not just the homepage. If they only
give a domain, proceed with the homepage and one obvious content URL and note the limitation.

Fetching is done with your **`web_fetch` tool**, not bash — bash here can't reach the open web.
Fetch each artifact, then reason over what comes back (and hand robots.txt to the script).

## Audit procedure

Work through these in order. Stop and flag anything critical loudly — a single blocked
retrieval bot can explain the entire problem, and there's no point polishing schema if ChatGPT
can't fetch the page at all.

### 1. Crawler access — robots.txt (critical layer)
`web_fetch` `https://<domain>/robots.txt`, save the raw text to a file, and run:

```
python scripts/check_robots.py <saved-robots.txt> [--path /a/real/content/path]
```

The script reports, for every known AI crawler, allowed vs blocked, split into retrieval bots
(blocking = invisible in that engine — **critical**) and training bots (a strategic choice —
informational). Test a real content path too, not just `/`, since broad disallows often wall
off exactly the section you want cited. See `references/ai-crawlers.md` for what each bot powers
and how to reason about it.

### 2. Crawler access — CDN / WAF (critical, and invisible to robots.txt)
robots.txt is a request, not a wall. Cloudflare/Akamai/security-plugin rules routinely block AI
user-agents at the edge even when robots.txt allows them — Cloudflare's managed "block AI bots"
toggle is a frequent silent culprit. You can't confirm this from robots.txt, so always include
it as a **manual verification step**: check the CDN's AI-bot settings, WAF custom rules matching
the user-agents in the reference, and origin logs for 403s against those agents. Flag it as
"must verify" rather than pass/fail.

### 3. Server-side rendering (critical)
`web_fetch` a representative content URL and check whether the **main content is present in the
returned HTML**. Many AI crawlers don't execute JavaScript reliably, so content injected
client-side (common with unrendered SPAs) simply isn't seen. Signal: if the fetched HTML returns
the real article text, it's server-rendered — good. If it comes back as a near-empty shell, a
loading state, or just nav/footer with no body, the content is JS-dependent — **critical**,
because the engine receives a blank page. Recommend SSR, static generation, or prerendering.

### 4. Structured data / schema.org (important)
In the fetched HTML, look for JSON-LD (`<script type="application/ld+json">`) and note which
types are present and correct: `Organization`, `Article`/`BlogPosting`, `Product`, `FAQPage`,
`HowTo`, `Person`, `BreadcrumbList`. Schema helps engines resolve entities and pull structured
answers (FAQ, product attributes). Missing or malformed schema is *important*, not critical —
it limits richness rather than blocking access. Flag invalid JSON-LD specifically; broken schema
can be worse than none.

### 5. llms.txt (nice-to-have, trending)
`web_fetch` `https://<domain>/llms.txt`. This proposed standard offers a curated markdown map of
a site's key content for LLMs. Report present/absent and, if present, whether it's a real
curated map or a stub. Treat absence as an opportunity, not a defect — adoption is still
emerging and engines don't yet require it. If the user wants one, offer to draft it from the
sitemap and key URLs.

### 6. Indexability and canonicalization (important)
On each fetched page, check for `<meta name="robots" content="noindex">` (a key page marked
noindex is **critical** — it removes the page from the index AI surfaces draw on) and a sensible
`<link rel="canonical">` (self-referential on canonical pages; not pointing somewhere unexpected
that would suppress the page). Confused canonicalization splits signals and can hide the version
you want cited.

### 7. Sitemap and freshness (important / minor)
Confirm an XML sitemap exists (referenced in robots.txt or at `/sitemap.xml`) and that entries
carry `<lastmod>`. Check whether pages expose a visible or structured last-updated date
(`dateModified` in schema). Recency is a trust signal for time-sensitive queries; stale or
date-less content gets passed over. Missing `lastmod` is minor; no sitemap at all is important.

## Severity model

Sort every finding into one of three buckets — this ordering is the point of the audit:

- **Critical — breaks AI visibility:** retrieval bot blocked (robots.txt or WAF), main content
  not in server-rendered HTML, key page `noindex`, whole-site disallow.
- **Important — limits citation quality:** no/broken schema, confused canonicalization, no
  sitemap, weak freshness signals.
- **Minor / opportunity:** missing `lastmod`, no `llms.txt`, additional schema types worth adding.

## Report format

Always return this structure, in the user's language:

```
# GEO Technical Audit — <domain>

## Verdict
[2–3 sentences: can engines reach and parse this site today? The single biggest blocker, if any.]

## Critical — fix first (breaks AI visibility)
- [Finding] — evidence: [what you saw] — fix: [specific action]

## Important — limits citation
- [Finding] — evidence — fix

## Minor / opportunities
- [Finding] — fix

## Must verify manually
- CDN/WAF AI-bot blocking (Cloudflare toggle, WAF rules, origin 403 logs)
- [anything web_fetch couldn't conclusively determine]

## Crawler access matrix
[paste/summarize check_robots.py output — retrieval vs training]
```

Lead with the verdict and the criticals. Give evidence for each finding (what you actually saw
in the fetch), because "you're blocking PerplexityBot" is only actionable when paired with the
line from robots.txt that does it. Be honest about the limits of remote checking — where you
can only infer (WAF, JS rendering edge cases), say so rather than asserting a false pass.
