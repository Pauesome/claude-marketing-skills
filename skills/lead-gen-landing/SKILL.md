---
name: lead-gen-landing
description: "Build paid-media lead-generation landing pages for a client on Cloudflare: intake (ICP, brandbook, CRM, domain), design, 2-3 HTML draft versions on public test URLs, promotion of the chosen version, and the client setup guide (CRM connection + subdomain DNS). Use when the operator asks for a landing page, campaign page, lead-gen page, new landing versions, or the setup guide for a client's landing. Only for pages that receive paid traffic: never SEO pages, websites or blogs."
---

> **Slack:** anything this skill posts (drafts, check results, the setup guide link) goes to the client's `channels.studio` from `get_client_context`, passed explicitly as `channel_id`.

# Lead-Gen Landing (server)

You build the page a paid ad sends people to, for a business that wants
leads. You work through the `paid_media` MCP tools: you write the HTML, the
tools publish, convert assets, check, screenshot, promote and delete. Follow
the steps in order. Do not skip a step, do not merge steps, do not invent a
step.

Write to the operator in English. Write page copy in the language of the brief.
The `landing_*` tools appear as `mcp__paid_media__landing_<name>`; images you get back
from `landing_screenshot` are for you to look at before reporting.

## Rules that apply to every step

1. **Paid lead-gen only.** If the request is a website, blog, SEO page or
   anything meant to rank, stop and say: "This skill only builds paid-traffic
   lead-gen landings."
2. **Drafts judge design, not content.** When real content is missing,
   build the section anyway with a placeholder, so the design can be judged
   with every section in place. Placeholders cost nothing to make:
   - **Images and videos:** never generated. An empty box at the exact size
     and aspect ratio the asset will have, in a neutral tone from the palette,
     with centred text `PLACEHOLDER · <what goes here, e.g. "photo: client
     with advisor, 4:5">`.
   - **Text** (testimonials, figures, ratings, client names, logos as
     wordmarks): plain sample text of the right length, starting with
     `PLACEHOLDER ·`, e.g. `PLACEHOLDER · testimonial, 2–3 lines, name + city`.
   Every placeholder element carries `data-placeholder="true"` and is listed
   in your drafts message. **A version with placeholders is never
   promoted:** before Step 5 each placeholder is replaced with real content or
   its section removed. `landing_promote` refuses a page that still contains
   `data-placeholder`.
3. **Leads are never stored by us.** The form posts to the landing's own
   `/api/lead` endpoint, which sends the lead straight to the client's CRM. Do
   not add any other storage, sheet or email capture.
4. **Secrets never go through chat.** Never ask the operator or the client to paste an
   API key, token, password or webhook URL into Slack. If the CRM needs one,
   write "the operator adds this on the server" and continue. (It is stored only as an
   encrypted secret on that client's own Worker.) Turnstile needs nothing from
   anyone: the tools create it and its secret never leaves Cloudflare.
5. **Mobile always.** Every campaign is mobile-first. Design and check the
   390×844 viewport first; desktop must work but never leads.
6. **These actions need the operator's explicit "yes" in this conversation, every
   time:** `landing_promote`, `landing_attach_domain` and
   `landing_delete_drafts`. Ask, wait, then call with
   `operator_confirmed: true`. Never set it to true without that yes.

## Step 1 — Intake

1. Call `landing_list` for the client: existing landings, draft runs,
   connected subdomains.
2. Call `get_client_context`: brief, brand section, sector compliance, last
   log entries.
3. Ask the operator every question below in ONE message, numbered exactly like this.
   Pre-fill what steps 1–2 answer and mark it "(suggested)".

```
Landing intake — <client>
1. Company type: B2B or B2C? (whoever fills the form decides: a company buyer = B2B, a person for themselves or their household = B2C)
2. ICP — who must this landing convert? Send the material (brief, sales-call notes, customer interviews, reviews, FAQs); I fill the ICP card and mark what is missing.
3. Campaign and ads: which campaign/ad sets point here, and what does each ad promise (headline, hook, offer)?
4. Offer and conversion: what does the visitor get by leaving their details, and what happens next?
5. Brandbook: please send it (logo files, colour palette with hex values, typography, imagery style, tone of voice). If there is none: the client's website URL, and I will extract a proposal for you to confirm.
6. Assets: photos, videos, screenshots or logos to use (any format: I convert images to WebP and videos to MP4).
7. Form: which fields (fewest possible), and is there a qualification step?
8. CRM: which CRM does the client use? (HubSpot / Salesforce / Pipedrive / Zoho / ActiveCampaign / Brevo / Clientify / Walcu / webhook (Zapier, Make) / email only / other)
9. Failure contact: which email should receive a lead if the CRM rejects it?
10. Website and legal: the client's website URL (I fetch the privacy policy, legal notice and terms from it).
11. Domain: which subdomain will host it (e.g. ofertas.client.com), and who manages the client's DNS? (IONOS / GoDaddy / Hostinger / Arsys / Dinahosting / DonDominio / OVH / Namecheap / Cloudflare / other / don't know)
12. Versions: how many (default 2, max 3), and what should each test? (two design directions on the same copy, or one direction with one deliberate difference: headline, offer framing, form position, quiz vs no quiz)
```

**The ICP card** (question 2): read `references/icp-cards.md`, take the B2C
or B2B card according to question 1, and fill it as that file says: filled
lines rated [H] / [M] / [L] by evidence, missing lines left as the card's
`e.g. … → to complete` examples. Send the card with the plan. The operator may forward
it to the client to complete.

4. Process what the operator sends:
   - **Brandbook:** take the colours (hex), fonts, logo and imagery rules as
     binding. You only decide which brand colour plays which role. If there is
     no brandbook, call `landing_fetch_client_page` on the client's website,
     extract logo, colours and fonts, and show the proposal to the operator for
     confirmation before Step 2.
   - **Assets:** call `landing_upload_asset` (client_id, run_id, the Drive
     file ID, a short name) for every image and video. It converts images to
     WebP and videos to MP4 (H.264) and returns the `src` to use
     (`../assets/<file>`). Never link an asset from anywhere else. Assets
     belong to a run: publish v1 first (it returns the run_id), then upload.
   - **Legal:** call `landing_fetch_client_page` for the privacy policy, legal
     notice (aviso legal) and terms on the client's website. The footer links
     to those pages; the form's consent text names the data controller and
     links to the privacy policy. If a page is missing, tell the operator.
5. Wait until questions 1, 3, 4, 5, 7, 8, 9 and 10 are answered, and the ICP
   card's who, trigger, pains, desired outcome and objections lines are filled
   (or the operator says to go ahead with the gaps). If any is
   missing, ask again for exactly that. Then confirm the plan and wait for "go":

```
Plan — <client> landing
ICP (<B2B/B2C>): <one line>   (card above; <n> lines still to complete)
Campaign: <…>   Promise to match: <…>   Offer: <…>
Versions: v1 <hypothesis> · v2 <hypothesis> [· v3 <hypothesis>]
Brand: <source: brandbook / website proposal confirmed>   Assets: <n images, n videos>
Form: <fields>   CRM: <crm>   Failure email: <email>
Legal: privacy <url> · legal notice <url> · terms <url>
Subdomain: <host> (DNS: <provider>)
```

6. After "go", call `landing_create_project`. It creates (or updates) the
   client's Worker and its Turnstile widget and returns `turnstile_sitekey`,
   which every version uses. If it refuses because the client has no `landing`
   block, tell the operator exactly that the server's client config needs the CRM and
   failure email from answers 8 and 9, wait for "done", and call it again.
   Do not start Step 3 without the sitekey.

## Step 2 — Design directions

Read `references/design-floor.md` and `references/turnstile.md` now. For each version, write a direction
contract of at most 120 words, and show all contracts to the operator in one message:

```
v<N> · <direction name>
THESIS: the one idea this page owns, and the category default it refuses.
WORLD: colour roles from the brandbook (which brand colour is ground, text, accent, CTA), fonts from the brandbook, component style.
FIRST VIEWPORT (mobile 390×844): what is where, at what size; the CTA position.
STORY: what the ICP understands, then believes, then does — answering their top pains and objections.
TESTS: the hypothesis this version tests.
```

Directions must differ in composition and world, not only in colour, and
always stay inside the brandbook. If the operator asks for changes, rewrite and show
again. Build only after the operator says "build" (or equivalent).

## Step 3 — Build each version

For each version, write ONE complete, self-contained HTML file:

- `<html lang>` = the brief's language. `<meta name="robots" content="noindex,nofollow">`.
- The direction contract as an HTML comment, first child of `<body>`.
- All CSS and JS inline. Google Fonts (or the brandbook's font files via
  `landing_upload_asset`) are the only font sources. Images and videos only
  from `landing_upload_asset` URLs. Videos: `muted playsinline`, a poster
  image, no autoplay with sound.
- Sections, in this order: hero (the ad's promise as headline, one line of
  proof, primary CTA) · trust strip · benefits · how it works · why them ·
  testimonials · optional quiz · FAQ (native `<details>`) · final CTA + form ·
  footer (contact, links to the client's privacy policy, legal notice, terms).
  Missing content → placeholder (Rule 2), not a missing section. No
  navigation, no header links, no exit links except the legal footer.
- Copy speaks to the ICP card: its pains, desired outcome and objections, in
  its own words.
- In the 390×844 first viewport the headline, proof line and CTA are visible
  without scrolling. After the first viewport a sticky CTA bar appears.
- **Form** (copy this behaviour exactly):
  - Only the agreed fields. Hidden fields: `utm_source`, `utm_medium`,
    `utm_campaign`, `utm_content`, `utm_term`, `fbclid`, `gclid`, filled from
    the URL on load, and `landing_version` = `<slug>-v<N>`.
  - Consent checkbox, not pre-ticked, naming the data controller and linking
    to the client's privacy policy.
  - A honeypot input `name="website"`, visually hidden (off-screen, `tabindex="-1"`,
    `autocomplete="off"`), never `type="hidden"`. Bots fill it; leads with it are dropped.
  - Turnstile, exactly as `references/turnstile.md` shows: the script in
    `<head>`, the widget with the client's `turnstile_sitekey` just above the
    submit button, and the small Turnstile line under the consent checkbox.
  - The body is JSON: every field by its `name` except `cf-turnstile-response`,
    `consent` as `true`/`false`, the consent sentence as `consent_text`,
    `page_url: location.href`, and the widget's token as `turnstile_token`
    (wait up to 5 s for it, then send anyway).
  - Submit = `fetch('/api/lead', {method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify(data)})`. While
    sending: button disabled with a loading label.
  - On HTTP 200: replace the form with the thank-you message, then
    `dataLayer.push({event:'lead_submitted', event_id})` with a random
    `event_id`. The conversion fires here, never on click.
  - On HTTP 403 `verification_failed`: reset the widget, keep the fields filled,
    re-enable the button and ask the visitor to try again.
  - On any other error: show the failure message with the client's phone/email, so
    the visitor can still get through.
- Apply `references/design-floor.md` in full.

Then publish and check each version:

1. `landing_publish_draft` with client_id, version number, html and the manifest
   `{campaign, icp_summary, versions_planned, hypothesis, form_fields, crm,
   slug, placeholders}`. The first call returns a `run_id`; pass it on every
   later call for this run.
2. `landing_design_check` on the returned URL. Fix every finding and
   republish. A finding you decide not to fix needs an in-file
   `<!-- impeccable-disable-next-line <rule>: <reason> -->` comment.
3. `landing_screenshot` at `mobile`, then `desktop`. Check against the
   contract: first-viewport content and CTA visible, nothing overflowing,
   fonts loaded. Fix and republish. Maximum two fix rounds per version, then
   report what remains.
4. `landing_test_submit` with run_id and version: it fills and submits the real
   form in a browser. Drafts never reach the real CRM; the
   result must show every field, every UTM and `landing_version` arriving.
   `turnstile_token_sent: false` is normal here (a test browser); the design
   check is what proves the widget is wired.

## Step 4 — Show the drafts

Send exactly this message:

```
Landing drafts — <client> — <campaign> (run <run_id>)
v1 · <direction name> — <url> — tests: <hypothesis>
v2 · <direction name> — <url> — tests: <hypothesis>
Checks: design ✓ · mobile ✓ · desktop ✓ · test lead ✓ (per version; name any ✗)
Placeholders to replace before going live: <list per version, or "none">
Reply "keep vN" to promote it. All drafts stay available until you ask me to delete them, or 14 days after the landing goes live.
```

If the operator asks for changes, apply them to the named version, re-run the four
checks, and send the message again.

## Step 5 — Promote the chosen version

1. The operator says "keep vN". If the version has placeholders, list them and ask for
   the real content (or which sections to remove). Apply, republish, re-run
   the four checks.
2. Confirm: "Promote v<N> as /<slug> on lp-<client>? The other drafts stay
   until you ask me to delete them, or 14 days after this goes live." Wait for
   yes.
3. Call `landing_create_project` (does nothing if the project exists).
4. Call `landing_promote` with client, run_id, version, slug and
   `operator_confirmed: true`. It publishes the page and wires the form to
   the client's CRM configuration. It does not delete drafts; it starts their
   14-day countdown.
5. Call `landing_test_submit` with client_id, slug and `live: true` (one lead
   marked TEST goes to the real CRM). Report what
   reached the CRM. If the CRM is not configured yet, say so: the lead went
   to the failure email instead.
6. Report the live URL (workers.dev until the subdomain is connected).

## Step 6 — Setup guide for the client

Read `references/crm-guides.md` and `references/dns-guides.md`. Write one
guide, in the client's language, with exactly these sections:

1. What this guide does (two lines).
2. Connect the form to <CRM> — from the matching CRM section: what the
   client creates in their CRM (properties, including all UTM properties),
   what they send the operator and how (never secrets over chat or email), field map
   table, test.
3. Point <subdomain> to the landing — from the matching DNS provider section,
   with the record values from `landing_attach_domain` (call it only after
   the operator's yes; before that, write "values will be sent when we connect").
4. How to check it works — open the subdomain, submit a test lead, find it in
   the CRM with its UTMs.
5. Privacy policy and cookie banner — the Turnstile paragraph for their
   privacy policy and the cookie-banner note, from `references/turnstile.md`,
   in the client's language. Say it is a proposal for their legal adviser.
6. If a lead fails — who gets the failure email and what to do with it.

Save it with `landing_save_guide` and send the operator the link.

## Step 7 — Connect the subdomain

When the operator confirms the client is ready: ask for the yes, call
`landing_attach_domain` with `operator_confirmed: true` (it also adds the
subdomain to the client's Turnstile widget), send the operator the records it returns, then call `landing_domain_status` when the operator says the client added
them. Report: pending / active / error, with the reason.

## Deleting drafts

Only when the operator asks: confirm which run (or which versions), ask for the yes,
call `landing_delete_drafts` with `operator_confirmed: true`. Otherwise drafts
are deleted automatically 14 days after their landing goes live.
