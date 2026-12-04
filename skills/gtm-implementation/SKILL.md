---
name: "gtm-implementation"
description: "Build, fix, test and publish Google Tag Manager setups: new tags/triggers/variables, Enhanced Conversions, Consent Mode v2, Meta pixel event_id / advanced matching, form-submit conversions, and checking that a page's tracking works (dataLayer, what fires, whether email/phone leave unhashed). Use for any request about GTM, tags, tracking on a website, 'is the conversion firing', 'check the dataLayer', 'set up enhanced conversions', or a rollback of a GTM publish."
---

> **Running on the ops bot.** Tools are `mcp__paid_media__<name>`. English only.

# GTM: build → test → propose → publish only after the operator's OK

Nothing you do goes live until the operator replies **ok** to a proposal in Slack. Edits live in a workspace this server creates (named `Claude · …`); every other workspace (Default Workspace included) is read-only for you.

## 1. Find the container and read it
- `gtm_list_containers` → every container the server's Google user can reach (`public_id` GTM-…, domains). If the site's container isn't there, say so: the server's Google user must be added to that container (Publish permission).
- `gtm_test_page` on the live URL without `workspace_id` first: it shows the containers the page loads and what fires today. Start from facts, not assumptions.
- `gtm_read_workspace` (by `public_id`) → full tags/triggers/variables JSON. Read before editing; copy parameter shapes from existing tags rather than inventing keys.

## 2. Build
1. `gtm_start_workspace` — one workspace per change set, with a clear title and a description of the goal.
2. `gtm_upsert_entity` / `gtm_delete_entity` / `gtm_enable_builtin_variables`. `body` is the GTM API v2 resource. Common types: `googtag` (Google tag), `gaawe` (GA4 event), `awct` (Google Ads conversion), `gclidw` (Conversion Linker), `awec` (User-Provided Data variable), `html` (Custom HTML — avoid when a template exists), `cvt_…` (gallery templates, e.g. the Meta pixel template), triggers `formSubmission`, `customEvent`, `pageview`, `click`.
3. `gtm_preview_workspace` — must compile (`compiler_error: false`) with no `merge_conflict`. It lists the changes; check they're only the ones you meant.

## 3. Test
`gtm_test_page` with `public_id` + `workspace_id` runs the unpublished workspace in a headless browser: before consent → after accepting cookies → after submitting the form.
- **Submitting creates a real lead in the client's CRM.** Only use `form: {submit: true}` when the operator asked for a lead test (or approved it). The lead is `test+gtm-…@agency.example`, name TEST GTM; tell the operator in Slack so it can be deleted from the CRM. Without permission, test with `form` omitted (page view + consent only).
- Test the page where the form really is (and the thank-you page if the conversion fires there); add `mobile: true` for a second pass when the traffic is mostly mobile.
- Read every check. `fail` must be fixed before proposing; explain any `warn` you leave.

What the checks mean:
- `pii_unhashed` fail → a raw email/phone went to a third party (URL, GA4 parameter, pixel). Fix before anything else.
- `enhanced_conversions` fail → the Google Ads conversion has no user data: add a User-Provided Data variable (`awec`, from CSS selectors or dataLayer keys) to the conversion tag / Google tag. Google's tag hashes it in the browser; the test confirms what's actually sent.
- `consent_*` → Consent Mode v2: defaults denied for ad_storage, analytics_storage, ad_user_data, ad_personalization; the CMP's update must reach Google tags. Required in Spain/EU. `fires_before_consent` (Meta/TikTok/LinkedIn before acceptance) must be fixed.
- `meta_event_id` warn → add an event_id (needed the day CAPI is on, harmless before).
- `conversion_fired` fail → nothing fired after submit: the trigger doesn't match this form (HubSpot forms in iframes don't fire GTM's form trigger; use the form's dataLayer/message event or the thank-you page).

## 4. Propose
`propose_gtm_publish` with the workspace, a version title, the why, and the `test_ids` of the tests you ran. It posts the change list + test results in the approvals channel of the client that owns the container (matched automatically; pass `client_id` if you know it), or in #ops-chat when the container isn't a client's. Then stop and wait.

When the operator replies in that thread, follow `ad-change-approvals` (it calls `execute_approved_gtm_changes`). The executor refuses if the workspace was edited or someone else published since the proposal — then make a fresh proposal.

## Rollback
`propose_gtm_rollback` (default: the version before the live one) → same approval. Offer it whenever a publish is followed by a tracking drop.

## Never
- Publish or claim something is live without the executor's ✅ in the thread.
- Hard-code personal data, API tokens or access keys in tags.
- Remove or pause tags you didn't create without listing them explicitly in the proposal's why.
- Leave abandoned workspaces: `gtm_discard_workspace` when a change set is dropped.
