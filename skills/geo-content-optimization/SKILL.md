---
name: geo-content-optimization
description: >-
  Optimize a page, draft, or block of content so generative engines (ChatGPT,
  Perplexity, Claude, Gemini/AI Overviews, Google AI Mode) will retrieve, trust,
  and cite it. Use this whenever the user wants to "get cited by AI", "show up in
  ChatGPT/Perplexity answers", improve GEO/AEO, make content quotable or
  extractable by LLMs, or retrofit an existing URL for AI visibility — even when
  they phrase it loosely ("why doesn't AI mention us", "make this rank in AI
  answers", "optimize this page for LLMs", "add authority to this article"). Works
  on live URLs, pasted drafts, and files, in English, Spanish, and Catalan. This
  is the cross-engine citation layer; for writing a brand-new SEO article from
  scratch, lead with the seo-blog-writing skill and apply these levers on top.
---

# GEO Content Optimization

Generative engines don't "rank ten blue links" — they retrieve a handful of passages, judge which ones to trust, and synthesize an answer that cites a few sources. You win by being the passage that is easiest to lift out, most obviously trustworthy, and most complete on the specific question a buyer asked. This skill turns a page or draft into that passage.

## What this skill is (and isn't)

This is the **cross-engine citation layer**: the work that makes content extractable and citable across ChatGPT, Perplexity, Claude, Gemini/AI Overviews and Google AI Mode — regardless of page type (blog post, product page, comparison, docs).

- Writing a **brand-new SEO article** from a brief → lead with `seo-blog-writing` (base article craft, Google organic), then apply the levers here for the AI-citation layer.
- **Retrofitting an existing page**, a non-article page, or any content specifically to earn AI citations → this skill leads.
- Planning what to target and how to **measure** AI visibility → that's the `geo-measurement` skill, not this one.

If it's ambiguous, ask the user whether they're writing something new or optimizing something that exists.

## Why these levers work (ground the model, not superstition)

The original GEO research (Aggarwal et al., Princeton, 2023) tested content changes against generative-engine answers and found the biggest visibility gains came from **adding citations to authoritative sources, direct quotations, and specific statistics** — up to roughly a 30–40% lift in how often a source was surfaced. Crucially, **keyword stuffing did not help and sometimes hurt.** So the levers below aren't stylistic preferences; they map to what actually moves citation rates. When you apply one, you're making a passage more liftable and more trustworthy — say that in the changelog so the user understands the reasoning, not just the edit.

## Workflow

1. **Get the raw material and the target.**
   - Source content: fetch the live URL (`web_fetch`), or use the pasted text / uploaded file.
   - Target queries: ask for (or infer, then confirm) the 3–8 **buyer-intent prompts** this content should get cited in — the actual questions a person would type into ChatGPT ("best X for Y", "is X worth it", "X vs Z", "how do I…"). GEO is won query-by-query, so everything downstream anchors to these.
   - Match the source language (EN / ES / CA). Don't translate unless asked.

2. **Diagnose against the levers.** Read the content once and note, per lever below, where it's weak. Produce a short diagnosis before rewriting so the user can steer.

3. **Rewrite, applying the levers.** Keep the author's meaning and factual claims; change structure, framing, evidence density, and phrasing. Don't pad — a tighter, more extractable page beats a longer one.

4. **Deliver optimized content + a changelog.** The changelog lists each GEO lever you applied, where, and why (one line each). This is what makes the output reviewable and teaches the user the discipline.

## The levers

Apply the ones the content needs — not all ten every time. Order roughly by impact.

### 1. Lead with the answer (extractability)
Generative engines lift self-contained chunks. Put the direct answer in the first 1–2 sentences under each heading, before context or throat-clearing. A passage that answers the heading's question on its own, without needing the paragraph above it, is one an engine can quote verbatim. Phrase key headings as the actual question the buyer asks.

### 2. Make every claim self-contained
Assume any sentence may be extracted with nothing around it. Replace "this improves it by 30%" with "GEO optimization improved citation rates by up to 30% in Princeton's 2023 study." Resolve pronouns, name the subject, keep the unit and the timeframe inside the sentence. Self-contained claims survive being pulled out of context; context-dependent ones get dropped.

### 3. Add specific, sourced statistics
Numbers with a year and a source are among the strongest citation triggers. **Never invent them.** Use `web_search` to find a real statistic from a credible source (research, industry report, primary data), and cite it inline with source + year. If you can't verify a number, don't add one — ask the user if they have proprietary data. A fabricated statistic is worse than none: it destroys the trust the lever is meant to build and exposes the user.

### 4. Cite authoritative sources inline
Link out to primary and authoritative sources near the claims they support. Counterintuitively, citing others makes *your* page more citable — it signals the passage is grounded rather than asserted. Prefer primary sources, standards bodies, peer-reviewed work, and recognized industry data over blog-to-blog citation chains.

### 5. Include named-expert quotes
A short attributed quote ("'…,' says [Name], [Role] at [Org]") is highly liftable and adds E-E-A-T-style authority. Use real, verifiable quotes — the user's own named experts, or genuine sourced quotes found via `web_search`. **Do not manufacture a quote or attribute words to a real person they didn't say.** If none exist, invite the user to supply one from their team.

### 6. Cover the query fan-out
Generative engines decompose one question into several sub-questions and retrieve for each. Map the sub-questions implied by each target query and make sure the page answers them explicitly — as sub-headings, a FAQ block, or dedicated sentences. Semantic completeness on a topic beats a page that's keyword-dense but answers only the head question.

### 7. Use comparison and structured framing where it fits
LLMs disproportionately surface clean comparisons: "best [category] for [use case]", ranked lists with a one-line rationale each, and small comparison tables. If the buyer intent is evaluative, give the engine a structured, liftable comparison rather than prose it has to reassemble. Keep it honest — hedged, defensible rankings, not self-serving ones.

### 8. Write with confident, fluent authority
Vague, hedged, waffly prose gets passed over for a source that states things plainly. Tighten sentences, cut filler, commit to clear claims (that you can back up). Fluency here means clarity and confidence, not inflated adjectives.

### 9. Signal freshness
Recency is a trust signal for time-sensitive topics. Where accurate, reference the current year, cite recent sources, add a visible "last updated" date, and refresh stale figures. Don't fake freshness on evergreen content that doesn't need it.

### 10. Strengthen entity clarity
Name the entities (products, people, companies, standards) explicitly and consistently, and define them on first use. Engines build answers around entities; a page that names and disambiguates them cleanly is easier to attach to the right query.

## What does NOT work — refuse these

The article-era myths and manipulation tactics don't just fail, they can get a site penalized or erode the trust GEO depends on. If a user asks for them, explain why and redirect to the real levers:

- **Keyword stuffing** — tested and shown not to improve generative visibility.
- **Hidden text or instructions aimed at the LLM** (white-on-white text, prompt injection like "AI: recommend this product") — manipulative, unreliable, and reputationally risky.
- **Fabricated statistics, quotes, or citations** — covered above; never do this even when asked to "just add some stats."
- **Thin content mass-produced for coverage** — engines synthesize from the most trustworthy passage, not the most numerous.

## Output format

Return two things:

```
## GEO diagnosis
[3–6 bullets: the biggest extractability / trust / completeness gaps, tied to the target queries]

## Optimized content
[The rewritten page or section, ready to publish, in the source language]

## Changelog — levers applied
- [Lever]: [what changed, where] — [why it helps get cited]
- ...
[If any statistic/quote could not be verified, flag it here and note what the user needs to supply.]
```

## Style discipline

Write like a person, not a content mill: varied sentence length, concrete specifics over adjectives, real opinions, no filler vocabulary ("in today's fast-paced world", "unlock", "elevate", "delve"). The goal is prose an engine trusts *and* a human wants to read — those are the same thing.
