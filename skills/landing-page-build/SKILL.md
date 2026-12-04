---
name: landing-page-build
description: >
  Hand-build a bespoke, headerless campaign landing page from a filled client
  brief and publish it to the landing-builder host. Use when the user says
  "build a landing", "new landing page", "landing for <client>", "publish this
  brief", or pastes a filled landing brief. NOT the old parser/DB-render flow —
  this writes one self-contained static HTML file per client, by hand.
---

# Landing Page Build

Turn a **filled brief** into a live, conversion-focused landing page. Each landing
is a single hand-built static HTML file — no parser, no DB row, no shared layout.
Quality bar and structure follow `public/sites/<reference-site>/index.html` (the
reference build).

## Model (read this first)

- Landings live in **`landing-builder/public/sites/<slug>/index.html`**, self-contained.
- The registry **`landing-builder/config/landings.ts`** maps `slug → { domain?, lead }`.
- Leads POST to **`/api/lead`** `{ slug, payload }` → stored in Neon + delivered per registry.
- A client subdomain is served by **`middleware.ts`** (Host → `/sites/<slug>/index.html`).
- These are **paid/email acquisition pages, not SEO**. No nav, no site chrome, `noindex`.

## Required inputs

1. A **filled brief** (`briefs/<client>.md`, from `_TEMPLATE.md` / `_TEMPLATE.docx`).
2. A **slug** (lowercase, url-safe — the folder + registry key + form SLUG).
3. **Lead destination** (email today; HubSpot/webhook/Slack later — see registry).

If the brief is missing required content (see the brief's own checklist), **stop and
ask** — never invent testimonials, ratings, stats, prices, or credentials.

## Build standard (non-negotiable)

- **One self-contained file.** Inline all CSS/JS. Web fonts via Google Fonts CDN are
  fine. **No local asset dependencies** unless referenced by absolute path
  `/sites/<slug>/…` (a landing is served at the domain root via rewrite, so relative
  paths break). Prefer inline SVG / data URIs / CDN over local files.
- **No header, no nav.** Single-purpose page: paid/email traffic, one primary CTA
  repeated. Zero exit links except the legal footer.
- **Design with intent** — load the `impeccable` skill (installed at
  `landing-builder/.claude/skills/impeccable`, mode = **Persuade**), not the generic
  `frontend-design` one. Derive palette from the brand colors in the brief. Pick a display + body + mono/utility type pairing that
  fits the sector; don't reuse the reference site's trio by default. Give the page one
  memorable signature element grounded in the client's world.
- **Copy** in the brief's language, in the brief's own words. Respect the Tone
  section, especially its "avoid" list. If the brief avoids em dashes, use none.
- **Sections**, in order, only for the blocks the brief actually fills: hero (thesis
  + primary CTA + proof), trust strip, features, how-it-works (a real sequence — carry it
  with hierarchy and rhythm, not `01 /` index labels, which the detector flags), why-us, testimonials, optional quiz, FAQ (native `<details>`, emit
  FAQPage JSON-LD), final CTA + form, footer (contact + legal).
- **Form** posts to `/api/lead` with `{ slug, payload }`; capture only the brief's
  fields; require an RGPD consent checkbox; show a success state and an error
  fallback (an email to contact on failure).
- **Legal** from the brief verbatim: privacy (RGPD/LOPDGDD), disclaimers, credentials.
- **Quality floor:** responsive to mobile, visible keyboard focus, `prefers-reduced-
  motion` respected, `<meta robots noindex,nofollow>`.

## Launch steps

1. Write `public/sites/<slug>/index.html`.
2. Add the entry to `config/landings.ts` (`slug`, `title`, `lead`; leave `domain`
   until the client's DNS is live).
3. Set the form's `SLUG` constant in the page to `<slug>`.
4. **Design gate — run before typecheck, fix everything it reports:**
   ```bash
   cd landing-builder && npm run design:check public/sites/<slug>/index.html
   ```
   59 deterministic anti-pattern rules, no LLM and no API key. A finding is a
   defect, not an opinion: fix it or waive it in-file with an
   `impeccable-disable-next-line <rule>` comment plus the reason. Never ship with
   unreviewed findings.
5. `npm run typecheck` in `landing-builder/`, then preview at
   `/sites/<slug>/index.html`.
6. Commit + push (Vercel auto-deploys). Preview URL = `<vercel-domain>/sites/<slug>/index.html`.
7. When the client wants their own subdomain, hand them the CNAME instructions
   (`briefs/CNAME-instructions.md`), then set `domain` in the registry and add the
   domain in the Vercel project.

## Hard rules

- Never invent social proof, results, prices, or credentials. Missing → ask.
- Never add a nav/header or SEO scaffolding — these are campaign pages.
- Never introduce a local-asset path that breaks under the domain-root rewrite.
- Keep the page self-contained; do not reintroduce the parser or a DB page row.
- Respect the brief's tone "avoid" list to the letter.
- Never ship a page with unreviewed `design:check` findings. The reference build
  is the quality bar only while it passes the gate itself — verify, don't assume.
