---
name: seo-blog-writing
description: Write a publishable SEO blog article that holds up under Google's 2026 algorithm — post-AI Overviews, post-Helpful Content System, post-NavBoost. Use this skill whenever the user wants to draft, write, rewrite, expand, or finish a blog article, long-form post, pillar page, guide, or content-marketing piece intended for organic search traffic. Trigger this skill even when the user describes the goal informally ("write me an article on X", "turn this brief into a draft", "I need a blog post about Y", "expand this outline", "help me write the section on Z", "this article feels generic, fix it"). Use it in English, Spanish, and Catalan. Pair with `seo-organic` when the user needs a brief, audit, or diagnosis first — that skill plans, this skill writes. Do NOT use this skill for LinkedIn posts, ad copy, landing-page conversion copy, newsletters, or short social content — those have different mechanics.
---

# SEO Blog Writing

Writing skill for publishable blog articles optimized for organic search in 2026. The single hardest thing about ranking content today is not technical — it's writing something that doesn't read like every other AI-generated article on the topic. That's what this skill is built around.

## What changed about SEO writing in 2026

Five things shape every decision in this skill. If you internalize these, the rest follows.

1. **Commodity content is dead.** Google's official guidance now explicitly contrasts "7 Tips for First-Time Homebuyers" (commodity, common knowledge, anyone could write it) with "Why We Waived the Inspection & Saved Money: A Look Inside the Sewer Line" (unique, experienced, irreplaceable). The first will not rank in 2026. The second will. This is the single biggest content principle.

2. **AI Overviews absorb informational clicks.** For definitional and how-to queries, 70–95% of SERPs now trigger an AIO. The clicks are gone. The new game on informational queries is being *cited* inside the AIO, not winning the click below it. See `references/aio-citation-hooks.md` for what gets cited.

3. **Topical authority beats keyword targeting.** A site with a pillar + 20 supporting articles on the same topic outranks a site with one isolated article on a higher-volume keyword. Single-article briefs need to acknowledge what cluster they live in.

4. **First-hand experience is now a ranking signal, not a "nice to have".** The first E in E-E-A-T (Experience) is the differentiator. Personal examples, screenshots of real work, specific numbers from real campaigns, dates, names of tools you actually used — these are what separate ranking content from invisible content.

5. **You don't need llms.txt, special markup, "AEO/GEO hacks", chunking, or schema gymnastics.** Google has explicitly debunked these. The work is in the writing.

Full citations and context: `references/google-2026-principles.md`.

## The workflow

### Step 1 — Establish the writing inputs

Before writing anything, you need these. If the user gives you a brief from `seo-organic`, most of this is already filled in; just confirm. If they hand you a raw topic, gather the missing pieces in a single ask — do not interrogate them across multiple turns.

Required:
- **Target query** (the primary keyword/question the article should rank for)
- **Search intent** (informational / commercial-investigation / transactional / navigational)
- **Audience** (job role, sophistication level, what they already know)
- **Language** (EN / ES / CA)
- **Brand / author voice** (whose first-person "I" or "we" is this written from? — the operator's, a client's, an organization's)
- **Source material** (screenshots, data, case examples, internal docs, links — *what the writer actually knows that the internet doesn't*)

Useful but optional:
- Target word count or section count
- Internal links to include
- Competitor articles ranking for the query (for differentiation, not for copying)
- CTA at the end

If the user has not provided source material — meaning real numbers, real screenshots, real client examples, or real opinions — **stop and ask for it before writing.** An article without source material will fail the commodity test in Step 5. This is the most important guardrail in the skill.

### Step 2 — Pick the article archetype

Don't default to the listicle. Pick the archetype that fits the intent and the source material the user has. Each archetype has a different structure (full templates in `references/article-anatomy.md`).

| Archetype | Best when | Example title |
|---|---|---|
| **Experience-led case study** | User has a specific real engagement to share | "How we cut SaaSCo's CPL 38% by killing the wrong PMax campaign" |
| **Original-data investigation** | User has run an analysis on real data | "What 14 weeks of Meta CPM data revealed about creative fatigue in B2B" |
| **Expert teardown** | User has strong opinions and can name names | "Why most Google Ads agencies still don't know how to read a search terms report" |
| **Decision framework** | User can teach a non-obvious mental model | "When to consolidate PMax campaigns (and when consolidation makes things worse)" |
| **Comparative guide** | Commercial-investigation intent, user has hands-on with all options | "GA4 vs Matomo vs Plausible for a B2B SaaS in 2026: what we actually use" |
| **Pillar page** | Building a topic cluster — wide and structured | "The 2026 guide to attribution for B2B SaaS" |

Avoid by default:
- "X tips for Y" (commodity)
- "Everything you need to know about Z" (commodity)
- "Ultimate guide to W" without genuine pillar-page intent and depth

If you don't know which archetype fits, ask once.

### Step 3 — Build the outline with citation hooks

Outlines for 2026 are different from 2020 outlines. The H2 structure has a dual job: serve the reader AND serve the AIO citation system. Both depend on H2s being phrased as the actual questions a person would type — not abstract section headers.

Bad H2 (2020): "Benefits of consolidation"
Good H2 (2026): "When does PMax consolidation actually help?"

Mandatory elements in every outline, regardless of archetype:
- **TL;DR block** at the top (3–5 bullet conclusions, extractable, named numbers)
- **A clearly stated answer in the first 150 words** to the primary query
- **Question-phrased H2s** (these are what gets pulled into AIO and PAA)
- **At least one comparison table OR data block** where the article makes a claim with numbers
- **A "what most people get wrong" section** — the contrarian / objection-handling block
- **One specific real-world example or screenshot**, named (client, project, date)
- **FAQ section** at the bottom with 4–8 questions that mirror long-tail variants of the query

What NOT to add (Google has debunked these in their 2026 guidance):
- Don't create separate articles for every variation of a query (scaled content abuse)
- Don't write tiny "chunked" sections to help AI parse it — write for humans, AI handles synonyms
- Don't fabricate schema markup or llms.txt files thinking they're required
- Don't pad with "long-tail keyword" variants — Google understands relevance without exact match

### Step 4 — Write the draft

Now write. Don't write in five sittings. Write the whole piece, then revise. Reference files matter more here than in any other step:

- `references/voice-and-anti-fingerprint.md` — how to write so it doesn't read like AI slop (and how to avoid the specific words/cadences Google's quality classifiers and human readers both flag)
- `references/article-anatomy.md` — the actual structural template per archetype
- `references/aio-citation-hooks.md` — the specific patterns that get extracted into AI Overviews
- `references/multilingual.md` — EN/ES/CA-specific conventions (different conventions per language; don't translate, write native)

Pacing rule: every ~300 words of explanation should be interrupted by something concrete — a number, a screenshot, a named example, a "here's what this looked like in practice", or a counterintuitive observation. Long stretches of abstract prose are the #1 commodity-content tell.

Length rule: there is no ideal length, and Google explicitly says so. Write as long as the topic deserves. Most B2B explainers settle at 1,200–2,000 words. Pillar pages 3,000–6,000. Stop adding sections the moment they stop adding insight.

### Step 5 — Run the five-test self-check before delivery

Run every draft through these five tests. If any fails, fix before delivering.

1. **The commodity test.** Could a generic LLM with no special context produce something 80% similar to this article? If yes, the source material isn't showing through. Go back and inject more first-hand specifics. Real numbers. Named clients (with permission). Specific dates. Screenshots. Quote yourself disagreeing with a popular take.

2. **The first-hand experience test.** Find at least 3 places in the article where the author shows they've actually done the thing, not read about it. If you can't find 3, the article fails this test.

3. **The citation hook test.** Identify the 3–5 passages in this article that are most likely to be extracted into an AI Overview. Each should be self-contained (makes sense outside the article), specific (named numbers or named entities), and answer-shaped (responds to a literal question). If you can't identify any, the article is invisible to AIO regardless of how well it ranks.

4. **The AI fingerprint test.** Scan for the giveaways listed in `references/voice-and-anti-fingerprint.md`. The most common: "navigating", "leverage", "delve into", "in today's fast-paced", "in the realm of", "it's important to note", three-item parallel structures repeated paragraph after paragraph, em-dash overuse, and AI's signature non-committal hedging on every claim. Strip them.

5. **The intent test.** Re-read the target query and the first 150 words of the article. Does the article answer that exact intent in those first 150 words? Informational queries need a clear answer at the top. Commercial-investigation needs the comparison framework at the top. Transactional shouldn't be a long article at all — it should be a product/service page.

### Step 6 — Deliver

Default output format: markdown, ready to paste into a CMS. Include:
- Suggested title (and 2 alternatives)
- Suggested meta description (150–160 chars, includes target query)
- Suggested URL slug
- The full article body in markdown
- A short "what's intentionally left out" note if you cut sections the user might have expected
- A short "what to add before publishing" note for anything you couldn't fill in (screenshots, internal links, author bio)

If the user asked for a different format (Google Doc structure, WordPress paste-ready, Astro frontmatter, etc.), match that instead.

## Important guardrails

**Don't write articles the user can't legitimately back.** If the user asks for an "experience-led case study" but has never done the thing, the article will fail Test 2 and won't rank. Push back. Suggest a different archetype.

**Don't invent client names, numbers, or screenshots.** If the source material is thin, use placeholders the user can fill in (`[NUMBER]`, `[CLIENT NAME]`, `[SCREENSHOT: search terms report showing X]`) and flag every placeholder in the delivery note. Never make up a HubSpot screenshot or a fake CPL number — these are the fastest way to destroy a marketing consultant's credibility.

**Don't write across both `seo-organic` and `seo-blog-writing` in the same response.** If the user needs a brief first, do the brief (via `seo-organic`) and stop. If the user has a brief, write the article (via this skill). Don't compress two skills into one turn.

**Multilingual: write native, don't translate.** ES and CA content for the Spanish market reads differently from EN content. Calque-heavy "translated-from-English" content fails the AI fingerprint test instantly. See `references/multilingual.md`.

**Be honest about ranking expectations.** Don't promise rankings. The article gives the page a chance to compete. Whether it ranks depends on the site's authority, the topical cluster around it, the backlink profile, and the competitor field — none of which the article itself controls.

## Reference files

- `references/google-2026-principles.md` — Google's official guidance, what to do and what they explicitly debunk
- `references/article-anatomy.md` — structural templates per archetype
- `references/voice-and-anti-fingerprint.md` — anti-AI-slop writing rules, AI fingerprint vocabulary in EN/ES/CA
- `references/aio-citation-hooks.md` — patterns that get extracted into AI Overviews
- `references/multilingual.md` — EN/ES/CA writing conventions
