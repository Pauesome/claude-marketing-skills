---
name: linkedin-post-writing
description: Write or rewrite LinkedIn posts that perform well under the 2026 360Brew algorithm. Use this skill any time the user wants to draft, rewrite, polish, edit, translate, or get feedback on a LinkedIn post — for personal brand, thought leadership, agency content, client posts, or company updates. Trigger this skill even when the user only describes the goal informally ("help me post about X", "I need to share this on LinkedIn", "turn this into a LinkedIn post", "what should I say about this on LinkedIn", "make this less AI-sounding"). Use it for posts in English, Spanish, or Catalan. Do NOT use this for LinkedIn Ads copy, InMail outreach, profile/headline writing, or LinkedIn newsletter long-form articles — those have different mechanics.
---

# LinkedIn Post Writing

A skill for drafting LinkedIn posts that earn organic reach under LinkedIn's current ranking model (360Brew, deployed throughout 2025–2026), without sounding like generic AI output.

## Why this skill exists

LinkedIn's 2026 algorithm is hostile to two things that most AI-assisted writing produces by default: low-effort templated content, and content that doesn't match the author's stated expertise. The model evaluates posts before they ever reach the feed and downranks anything that smells generic. The job of this skill is to produce posts that read like a specific human with specific knowledge wrote them, while still being structured for the way the algorithm actually distributes content.

The high-level mental model: **stop optimizing for impressions, optimize for saves and substantive comments.** The algorithm rewards depth and authority, not virality.

## When this skill triggers

Any of:
- The user asks to write, draft, rewrite, edit, polish, shorten, lengthen, or translate a LinkedIn post
- The user pastes raw text/notes/an article and asks for a LinkedIn version
- The user asks "should I post this on LinkedIn" or wants feedback on a draft
- The user wants help with a content series, weekly post, or thought-leadership piece
- The user asks "make this less AI-sounding" in a LinkedIn context

This skill does NOT apply to: LinkedIn Ads copy, Sponsored Content, InMail messages, connection request notes, profile/headline/About-section writing, or long-form LinkedIn newsletter articles.

## Workflow

Follow this sequence. Don't skip steps — each one prevents a specific failure mode.

### 1. Capture the raw material

Before writing anything, make sure you have:
- **The point** — the one specific insight, observation, or claim the post is built around. If you can't state it in one sentence, the post isn't ready.
- **The proof** — a specific number, anecdote, client situation, dataset, or named experience that only this user could provide. This is the single biggest defense against AI-fingerprint flagging. Generic claims with no proof are the single most common cause of AI-detected output.
- **The audience** — who specifically should read it (e.g., "in-house performance marketers running PMAX", not "marketers")
- **The language** — English, Spanish, or Catalan. If unclear, ask. Do not default.
- **The desired format** — text-only, document/PDF carousel, native video script, or image post. If the user hasn't specified, recommend based on the content (see `references/format-playbook.md`).

If any of these are missing and can't reasonably be inferred from context, ask one focused question to fill the gap. Don't write a generic draft and hope the user fills in the specifics later — that produces exactly the kind of post the algorithm penalizes.

### 2. Pick the structure

LinkedIn posts work best with this anatomy:

```
[HOOK — 1 to 2 lines, ≤210 characters]
[blank line]
[BODY — short paragraphs, often 1–2 sentences each, with whitespace between them]
[blank line]
[CLOSE — a sharp takeaway or a substantive question]
```

The hook is everything. On mobile, only the first ~210 characters show before "see more". If the hook doesn't earn the click, dwell time collapses and the algorithm caps distribution within the first hour.

Hook patterns that work:
- A specific number that defies expectation ("We spent €18K on PMAX last quarter. €11K of it went to one keyword theme.")
- A contrarian claim with stakes ("The 'best time to post' advice is wrong. Here's what actually moved my reach.")
- A confession or correction ("I was running offline conversions wrong for six months. Here's what it cost us.")
- A short, vivid scene ("My client called me at 11pm last Friday. Their Merchant Center had just disapproved 4,000 SKUs.")

Hook patterns that don't work:
- "In today's fast-paced world..." or any sentence that could open any article
- "I want to share a few thoughts on..."
- "Here are 5 lessons I learned..." (the listicle fingerprint — works sometimes but is a saturated structure)
- Rhetorical questions with obvious answers ("Want to grow on LinkedIn?")

### 3. Length by format

| Format | Sweet spot | Notes |
|---|---|---|
| Text-only | 800–1,200 characters | Long enough to earn 60+ second dwell time; short enough to read on mobile in one sitting |
| Document/PDF carousel | 5–10 slides, 1 idea per slide | Caption: ~500–800 characters teasing the value, not summarizing it |
| Native video | 30–90 seconds | Caption: ~500 characters with a clear opening hook |
| Image + text | Same as text-only | Single images underperform text-only by ~30%; only use if the image is genuinely additive |

### 4. Write to avoid the AI fingerprint

The algorithm doesn't really detect "AI" — it detects **genericness**. The fingerprint is a cluster of vocabulary, structural, and rhetorical patterns that show up disproportionately in low-effort LLM output. See `references/ai-fingerprint.md` for the full vocabulary list and structural tells, but the short version:

**Vocabulary to strip on the way out** — delve, tapestry, leverage, robust, seamless, holistic, transformative, game-changer, paradigm, multifaceted, navigate, impactful, crucial, vital, pivotal, foster, unlock, embrace, journey (when used metaphorically), landscape (when used metaphorically), realm, ecosystem (outside of literal tech context), revolutionize, elevate, empower, supercharge.

**Structural tells to break:**
- Uniform sentence length — vary deliberately
- Three-item parallel constructions everywhere ("X, Y, and Z")
- Predictable transitions ("However," "Moreover," "Furthermore," "In conclusion")
- The "Problem → Solution → Takeaway" template at every level
- A neat bow at the end ("And that's why...")
- Em-dashes used to insert a smooth aside (a real human uses them, but LLMs use them constantly and predictably)

**Rhetorical tells to break:**
- Restating the hook in different words at the close
- Empty hedge words ("It's important to note that...", "It's worth mentioning that...")
- "The truth is..." / "Here's the thing..." as fillers
- Closing with a generic motivational line

### 5. Inject specificity

After the draft is written, do a specificity pass. Replace any abstract noun phrase with the concrete thing it refers to. A few examples:

| Generic | Specific |
|---|---|
| "We saw great results" | "CPL dropped from €78 to €31 in three weeks" |
| "Most marketers" | "Three of the four B2B SaaS founders I spoke to last month" |
| "Recently" | "Last Tuesday" or "In October" |
| "Better engagement" | "Comment-to-impression ratio went from 0.4% to 2.1%" |
| "A client of mine" | "A Spanish industrial-services client running ~€8K/month on Google Ads" |

If the user can't supply this specificity, the post probably shouldn't exist yet. Push back: ask what concrete situation prompted the post.

### 6. Add a closing question that earns long comments

The close should invite a substantive reply, not a one-word reaction. The algorithm weighs comment depth heavily.

Good closing prompts:
- "Where does this break down for you?"
- "What's the version of this you've seen in your industry?"
- "I'm curious if anyone's tested the opposite — has it worked?"

Bad closing prompts:
- "Agree?" or "Thoughts?" (engagement-bait classifier flags low-effort prompts)
- "Comment YES if you agree" (explicit engagement bait — instant penalty)
- "Tag someone who needs to see this" (mass-tag flag)
- "Drop a 🔥 if you relate" (engagement bait)

### 7. Final compliance check

Before delivering, verify:

- [ ] No external links in the post body. If a link is essential, note: "Link goes in the first comment."
- [ ] No more than 3 hashtags, all relevant. No hashtag stuffing.
- [ ] No more than 5 @-mentions, and only if those people are likely to actually engage.
- [ ] Hook is under 210 characters and earns the "see more" click.
- [ ] At least one specific number, name, date, or anecdote is in the post.
- [ ] Closing question is substantive, not engagement bait.
- [ ] Vocabulary scrub: no fingerprint words from `references/ai-fingerprint.md`.
- [ ] Sentence rhythm varies (read it aloud — if it sounds like a TED talk, rewrite).
- [ ] Topic matches the user's stated expertise (don't help a paid-media expert post about crypto trading — the algorithm flags off-topic content).

## Output format

Deliver the post in this structure:

```
**Draft:**

[the post itself, formatted with line breaks ready to paste into LinkedIn]

---

**Notes:**
- Format recommendation: [text / carousel / video / image]
- Suggested first comment (if relevant): [link or follow-up]
- Hashtags (optional): [3 max]
- Why this should work: [1–2 sentence rationale tied to a specific algorithm signal]

**Alternative hook** (optional, if the post benefits from A/B options):
[a different opening line]
```

Keep the rationale honest. If the post is good but the topic is saturated, say so. If the user's specificity is weak and the post will likely underperform, say so and ask for more.

## Multilingual notes

The skill works in English, Spanish, and Catalan. A few language-specific considerations:

**Spanish** — the AI fingerprint vocabulary translates: avoid "potenciar", "impulsar" (when overused), "en un mundo cada vez más", "es crucial / fundamental / clave que" stacked sentences, "navegar el panorama", "transformador", "holístico". Spanish LinkedIn audiences tend to tolerate slightly longer hooks (≤230 chars) but the same dwell-time mechanics apply.

**Catalan** — same fingerprint risks as Spanish ("potenciar", "clau", "fonamental", "transformador"). Catalan LinkedIn content is rarer and more local — specificity (named companies, places, events in Catalonia) lands hard because there's less competing noise.

**Code-switching** — only mix languages if the user's audience genuinely does. Otherwise, pick one and stay in it.

## What "good" looks like (anchor examples)

**Bad — generic AI output (English):**

> In today's fast-paced digital landscape, leveraging data-driven insights has become crucial for marketers. Recently, I had the opportunity to work with a client who was struggling to optimize their campaigns. By embracing a holistic approach, we were able to unlock transformative results.
>
> Here are 5 key lessons I learned:
> 1. Data is everything
> 2. Test and iterate
> 3. Focus on the customer
> 4. Embrace AI
> 5. Never stop learning
>
> What are your thoughts? 👇

Why this fails: every sentence could open any article, no specifics, fingerprint vocabulary throughout, listicle skeleton, engagement-bait close. Will be capped at maybe 5% of followers.

**Good — same idea, rewritten:**

> A B2B client was burning €4,200/month on Performance Max. We turned it off for 14 days to test what would happen.
>
> Branded search held steady. Generic search picked up about 18% of the lost volume. Direct + organic moved by margin-of-error amounts.
>
> The "incremental" PMAX traffic? Mostly wasn't incremental. We were paying Google to take credit for clicks that would have happened anyway.
>
> The uncomfortable part: this isn't unique to that account. I've seen the same pattern in two other accounts this year.
>
> If you're running PMAX and haven't done a hold-out test, what's stopping you?

Why this works: specific number (€4,200), specific test design (14 days), specific finding (18%), counterintuitive claim with stakes, closing question that invites a real answer.

## Edge cases and judgment calls

**The user's draft is already good.** If the user pastes a draft that's already specific, well-structured, and free of fingerprint patterns, don't rewrite it just to feel productive. Light edits and a structural review are fine.

**The user wants to post about a sensitive topic** (layoffs, health, a public failure, geopolitics). Don't sand off the edges into corporate-speak. Specificity and emotional honesty perform best here, but check that the user is okay with the level of disclosure before publishing.

**The user's expertise doesn't match the topic.** If a paid-media professional asks for a post about crypto, raise the topic-DNA mismatch issue. The algorithm will suppress the post. Either tie the topic back to their core expertise (e.g., "what crypto's content marketing taught me about retention") or suggest skipping it.

**The user wants a viral post.** Reset expectations. Virality is no longer the optimization target on LinkedIn — saves, comment depth, and DMs are. A post that gets 800 views and 12 long comments from the right people outperforms a post with 80,000 views and 200 emoji reactions.

**The user wants you to ghostwrite as them.** Match the voice. If you don't have voice samples, ask for 2–3 of their previous posts before drafting. Without samples, ghostwriting will land in generic territory by default.

## Reference files

- `references/ai-fingerprint.md` — full banned vocabulary list, structural tells, and "tells in Spanish/Catalan"
- `references/format-playbook.md` — when to use text vs carousel vs video vs image, with format-specific structural rules
