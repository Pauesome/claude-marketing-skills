---
name: news-digest
description: Turn a batch of industry news articles into organised, structured raw material for LinkedIn content — summary, takeaways, practical implications, possible post angles, and the data needed to back them up. Use this skill whenever processing articles from the #news Slack channel, an RSS feed dump, a set of URLs, or any pile of industry links where the goal is to extract usable material rather than just read the news. Trigger it for the daily/weekly news digest scheduled task, and any time the request sounds like "what's worth writing about this week", "process these articles", "summarise the news and tell me what I could post about", or "organise this into content ideas". This skill organises material; it does NOT write posts — hand finished angles to the linkedin-post-writing skill.
---

# News Digest

Processes industry news into structured raw material for LinkedIn content.

## What this skill is and isn't

This skill **organises**. It does not decide what deserves a post, and it does not draft posts.

The distinction matters because the failure mode of news-to-content automation is producing commentary on someone else's announcement — the generic output that gets suppressed on LinkedIn and that the author would never publish. The way out is not filtering harder. It's extracting the substance and naming what the author would need to add from their own accounts to make a post worth reading.

Drafting happens separately, with the `linkedin-post-writing` skill, starting from the author's own data.

## Who this is for

A solo freelance paid media consultant (adapt this section to your own profile).

**Paid media is the core of the work**: Google Ads, Meta, LinkedIn Ads, TikTok, across B2C lead gen and B2B, roughly ten years in. Around it sits the technical layer they also sell — GA4, GTM, server-side tracking, attribution, HubSpot — and AI-assisted workflows built on their own MCP infrastructure.

Active accounts span B2C lead gen, B2B SaaS, automotive retail and local businesses. Works in Spanish, Catalan and English.

This matters for extraction: **pure paid media craft is in scope**, not just AI and workflow angles. A post about bidding behaviour or creative testing is as valid as one about AI in the workflow. Do not narrow the lens.

## Workflow

### 1. Gather

Read every article in the batch. From Slack, the RSS app's content arrives flattened into the message body as a Slack-formatted link followed by an excerpt:

```
<https://example.com/article-slug|Article Title>
Two or three sentences of excerpt text.
```

Parse the title and URL out of the `<URL|Title>` pattern. Read the full lookback window; don't stop at the first page of results.

Deduplicate by URL. When several sources cover the same story, merge them into one entry and keep all the links.

**Skip recurring recap posts.** Feeds publish daily or weekly roundups ("Daily Search Forum Recap", "This week in...") that are indexes of other posts rather than stories. They carry no extractable substance and would appear in every single digest. Exclude them entirely rather than marking them brief.

**Fetch the article for anything substantial.** The excerpt is two or three sentences — enough to classify an item, not enough to extract real takeaways from. For any item that looks like it has substance (a policy change, a test result, a named feature, a number), open the URL and work from the full article. Working from excerpts alone produces takeaways that just restate the summary, which is the main way this digest goes hollow.

### 2. Extract, per article

Process **every** article. Do not skip items for being minor, tactical, or unlikely to become a post — a marked-as-routine item still tells the reader they can stop thinking about it.

For each one:

- **summary** — two sentences on what actually happened or was claimed. Not a restatement of the headline. If the article is thin, say so plainly rather than inflating it.
- **takeaways** — one to three bullets of concrete substance: numbers, mechanisms, dates, named features, who it applies to. Skip if there genuinely isn't any.
- **implication** — one sentence on what changes for someone running accounts day to day. If nothing changes, write "No practical change." That's a useful output, not a failure.
- **post_angles** — zero to three specific claims they could make, phrased as claims rather than topics. "Broad match now behaves differently on low-volume accounts than the docs suggest" is an angle; "broad match changes" is not. Include craft angles, not only AI or process angles. Empty array is fine and common.
- **own_data** — what they'd have to pull from their own accounts to make any of those angles credible. Name the metric and the comparison, e.g. "CPL by campaign type across the two B2C lead-gen accounts, 30 days before and after the rollout". Skip if post_angles is empty.
- **depth** — `full` if the item has real substance, `brief` if it's routine or minor. Brief items get one line in the output.

### 3. Group into themes

Use this fixed vocabulary. Do not invent theme names — a stable vocabulary is what makes digests comparable week to week and prevents near-duplicate themes when batching.

- `Google Ads`
- `Meta & paid social`
- `LinkedIn & B2B paid`
- `Measurement & attribution`
- `Privacy & regulation`
- `AI in marketing work`
- `Organic & GEO`
- `Industry & market`

Each article goes in exactly one theme. Omit themes with no articles. Order themes by number of `full`-depth items, densest first.

### 4. Render

Write the digest in **Spanish**.

Structure:

```
[Period] — [N] stories, [M] themes

## [Theme name]

**[Title]** [link(s)]
[summary]
  › [takeaway]
  › [takeaway]
**Qué cambia:** [implication]
**Ángulos:** 
  – [angle]
**Datos que necesitas:** [own_data]

───

• **[Brief item title]** [link] — [summary]
```

Brief items go at the end of their theme, as single lines.

If posting to Slack: parent message with the theme list and counts, then one threaded reply per theme. A flat message hits Slack's block and character limits on any busy day, and an unthreaded wall of text doesn't get read.

## Rules that keep this useful

**Never inflate.** Most industry news changes nothing operationally. A digest where every item has an implication and three angles is a digest that's making things up, and it trains the reader to stop trusting it. "No practical change" and an empty angles array should be the most common outputs.

**Angles must be claims they could defend.** If the only possible post is summarising or reacting to the news itself, that's not an angle. Return an empty array.

**Don't write the post.** Not even a draft hook. The angle plus the required data is the deliverable. Specificity gets injected during writing, from real numbers.

**Don't rank or score.** No relevance percentages, no priority labels. Theme grouping plus the full/brief split is enough structure; scores invite the reader to skim past things the score got wrong.

## Edge cases

**Zero articles in the window.** Say so in one line and stop. Don't pad.

**A story covered by five sources.** One entry, all links, and note that the volume of coverage is itself a signal worth mentioning.

**Paywalled or thin content.** Work from the excerpt and say the extraction is limited by what was available. Don't infer the article's contents from its headline.

**Non-English articles.** Process normally. Note the source language if they'd need it for a post.

**Something touching an active account directly** (Google Ads automotive changes, Meta lead-gen form changes, LinkedIn Ads pricing). Flag it explicitly in the implication line — that's operational information first and content material second.

## Handoff

When they pick an angle, the next step is the `linkedin-post-writing` skill, starting from the data named in `own_data`. Do not carry this skill's output straight into a draft; the post needs their numbers, and this skill never has them.
