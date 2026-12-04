---
name: meta-ads-framework
description: >
  The account framework, action boundary and diagnostic method for Meta Ads
  accounts. Load this BEFORE analysing, recommending or changing anything on a
  Meta ad account — it overrides generic Meta best practice, which contradicts
  these accounts' rules in several load-bearing places. Owns the shared doctrine
  that the meta-ads-* skills apply. Activate on any request to analyse a Meta ad
  account, diagnose a metric change, review creatives, propose a budget move, or
  make a change on Meta.
---

# Meta Ads framework — read before acting

This skill exists because **generic Meta best practice is wrong for these
accounts in specific, load-bearing ways**, and a confident wrong recommendation
is worse than no recommendation.

Every rule below has been broken at least once in a real session. They are not
style preferences.

## This skill owns the doctrine

The `meta-ads-*` skills apply this method; they do not restate it and they do
not carry their own copies of it. Everything canonical lives in
`references/` here:

| File | Holds |
|---|---|
| `references/paid-media-diagnostics.md` | **Core method.** Identity, log decomposition, gate order, hierarchy traversal, statistical hygiene, action boundary. Read first. |
| `references/meta-diagnostics.md` | Meta platform layer — delivery systems, driver nodes, structure rules, metric definitions, dated platform facts |
| `references/creative-verdicts.md` | What the two verdict axes claim, and the input traps that turn a correct verdict into a wrong report |
| `references/modules/*.ts` | The verdict implementations, bundled for tracing a finding. **Never reimplemented, never quoted for constants** |
| `references/meta-mcp-tool-map.md` | The two-server contract, `meta-mcp` call conventions, failure semantics, write posture |
| `references/benchmarks-meta-spain.md` | Spain benchmarks and scoring scale — use these, not US figures |
| `references/compliance-eu-spain.md` | GDPR / LOPDGDD / AEPD / DSA. EU rules only, never CCPA/HIPAA |
| `references/platform-specs.md` | Creative specs and format limits |

**If a dependent skill runs without this framework loaded, it is running
blind.** Each of them opens by checking for it and stops if it is absent. That
check is deliberate: a silent fallback to generic best practice is the failure
this whole pack exists to prevent.

Dependent skills: `meta-ads-anomaly-diagnostic`, `meta-ads-deep-audit`,
`meta-ads-frequency-recommendations`, `meta-ads-change-proposal`,
`meta-account-review`, `meta-change-execution`.

**`meta-ads-setup-check` is deliberately standalone** and does not depend on
this framework. It is the skill you run when something is broken, so it must
work when nothing else is loaded. It carries its own minimal subset of the call
conventions; where the two disagree, `meta-mcp-tool-map.md` here is canonical.

**Scope is Meta.** Google, TikTok and LinkedIn share the core method in
`paid-media-diagnostics.md` but have no platform layer here yet. Do not apply
the Meta-specific rules below to another platform.

---

## Step 0 — always: load the account's own context

Call **`get_client_context`** first, with the `client_id`. It returns:

- the client **brief** (sector, ICP, compliance, sales cycle),
- the **state** file (live campaigns, budgets, experiments, blockers),
- the **most recent log entries** (what the last sessions decided and changed),
- a `rules` array plus an ordered `playbook`,
- and the account-specific configuration the rules below depend on.

**If `get_client_context` does not answer, make no ad-account changes and say
so.** Analysis without it is analysis against rules you cannot see. This is a
hard stop, not a preference — the tool is the only thing carrying the account's
own decisions into this conversation.

If it returns `warnings`, read them. A missing state file means the account's
recent history is absent and your recommendations may contradict a decision made
last week.

### Config the rules below read

Never assume any of these. Read them, and where a field is absent take the
conservative branch named.

| Field | Governs | Absent → |
|---|---|---|
| `meta_ads.ad_account_id` | every `meta-mcp` call | hard stop; do not guess an ID |
| `meta_ads.dataset_id` | Pixel / CAPI / EMQ checks | report dataset health as unavailable; do not hunt for one |
| `budgets` envelope + split | whether a budget move is pre-approved | **every budget move is Escalate** |
| `crm_capture_rate` | how far platform conversions overstate | treat platform CPA as an upper bound of performance and say the true rate is unknown |
| `attribution.utm_content_set` | whether an ad-to-lead join exists | **no join** — reconcile at platform level only |
| `creatives.video_source_policy` | where video bytes come from | Graph API only; expect Page-owned failures |
| `structure.budget_mode` | ABO vs CBO reasoning | read it from `ads_get_ad_entities` before reasoning about budget coupling |
| `slack.channel_id` | the review channel — one per client, carrying the whole loop | **do not post and do not execute**; present in chat instead. A change with nowhere to be recorded is a change the operator will lose |

Account facts belong in this config, not in this document. A new account should
require a config entry, never an edit to the framework. Slack channels, review
cadence and approval routing are account facts — they live in the client's
config, not in a skill.

### The review loop lives in one channel, one thread per cycle

The parent message carries the analysis and the numbered proposals. The
operator's approval is a reply in that thread. The execution record is another
reply in the same thread. Scroll one thread and you have the whole decision:
what was seen, what was proposed, what was decided, what happened.

That gives a free piece of state: **a thread with an execution reply is closed;
a thread without one is still open.** An approval that arrives late — after its
execution run has already reported "nothing approved" — is not lost, because
the next run finds the thread still open and picks it up.

**Post as the bot, never as the operator.** Use
`mcp-paid-media:send_slack_message`, which posts with the agency bot token and
returns the message `ts` and permalink. Do not use the Slack connector's send:
it authenticates as the operator, so the review and the approval would share an
author and a later run could no longer tell its own proposal from a human
decision. That author difference is the only structural discriminator the loop
has. The bot must be a member of the private channel — `/invite` once per
channel.

---

## The five-tool core loop

With both MCP servers connected there are ~180 tools visible. Five matter:

1. **`get_client_context`** — the framework and the account's own history.
2. **`get_dashboard`** — the numbers, read correctly. Use
   `section="reconciliation"` before any budget or channel-mix call: that is
   where true cost lives.
3. **`get_creative_verdicts`** — the sole authority on kill / hold / scale.
4. **`ads_update_entity`** (Meta's official MCP) — execute an approved change.
   **See Writes below for what "approved" requires.**
5. **`write_client_log`** — mandatory if anything changed.

Reaching past these before using them is almost always a mistake.

---

## The rules that produce a confident wrong answer

**1. Function-split ad sets share an audience by design.**
Ad sets split by *function* (testing vs winner) are supposed to overlap. The
audience-overlap merge remedy applies only to *audience* fragmentation. Merging a
testing ad set destroys the protected budget that stops winner-take-all delivery.

**2. Under ABO, any ad-set budget-size change is Escalate.**
Not autonomous — unless a monthly envelope and split are pre-approved in the
account's `budgets` config. Read that config; no envelope configured means every
budget move is Escalate. Pausing an ad that fails the level test *is* autonomous.
Confirm the budget mode from `ads_get_ad_entities` rather than assuming ABO.

**3. Creative kill/scale comes from `get_creative_verdicts`. Never recompute it.**
Raw CPA has no volume gate. A cheap CPA on 3 conversions is noise; an expensive
CPA on €25 of spend is not evidence. This rule has been broken by ranking ads in
a spreadsheet — the verdicts contradicted the ranking on 2 of 5 calls. Before
interpreting any verdict set, read `target_source`, `conversion_basis`,
`active_only` and its window. Those four change what the verdict means; the traps
are in `creative-verdicts.md`.

**4. CRM reconciliation is PLATFORM-level unless the account says otherwise.**
`utm_source` is reliable. `utm_content` is commonly unset on assets, and without
it there is no ad-to-lead join and no CRM-based CPA per creative. Read
`attribution.utm_content_set` — where an account has fixed this, a creative-level
join exists and this rule does not bind. Where the field is absent, assume no
join.

**5. Platform-reported conversions overstate performance.**
Wherever CRM capture is below 100%, quote true CPL from the reconciliation
section, not the platform CPA. Read the account's `crm_capture_rate` rather than
carrying a number from another account.

This is the same fact the verdict pipeline records as `conversion_basis:
"platform"` — verdicts are computed on Meta-attributed conversions, never CRM.
One finding, two routes: if a report quotes a CRM-derived CPL next to a verdict,
the two figures are not comparable and the report must say so.

**6. Fatigue is a replacement trigger, never a kill trigger.**
SCALE + fatigued means clone the angle with a fresh execution — not raise budget,
not kill.

**7. No kill, scale or diagnosis on an ad set in learning.**
Delivery is unstable by design. Report status, take no action.

**8. Video source is per-account. Images always come from the ad account.**
Read `creatives.video_source_policy`. Where it is `drive_first`, video bytes are
matched from Drive by ad name; the Graph API is only the fallback and returns
`(#10) Application does not have permission` for Page-owned videos. Where the
field is absent, the Graph API is the only route and Page-owned assets will fail.
A Drive miss is **not an error** — the folder need not hold the back catalogue.
Say the video was unavailable and analyse on metrics and copy.
**Never describe a video you could not decode.** `ads_get_ad_preview` is the last
resort: it confirms what the ad looks like without giving frame access.

**9. Frequency is a window metric, never a series.**
It is available at every level including ad, exactly as Ads Manager shows. But
`impressions / reach` is only valid for the range queried — one query per window,
never a summed or averaged daily series, and never from an hourly query (which
returns 0 for reach and frequency by design). A missing reach means *unknown*,
not zero: check the 13-month reach retention boundary and the reach throttle
first. Mechanics in `meta-diagnostics.md`.

**10. An empty tool result is not a pass.**
Both servers fail silently-empty and it always flatters the account. "Checked,
clean" and "could not check" are different lines in every output.

---

## The action boundary

Three classes. Getting this wrong means presenting a decision that is the
advertiser's as though it were yours.

**Autonomous is a closed list of exactly two actions.** It is deliberately
narrow, and narrower than it was: it holds only changes that are reversible in
one call, population-preserving, and backed by a verdict that owns its own
volume gate. Anything not named here is Propose or Escalate, and the absence of
a rule is never permission.

| Class | Meaning | Contents |
|---|---|---|
| **Autonomous** | Execute on approval, then log | **(a)** Pause an ad carrying a KILL verdict from `get_creative_verdicts`. **(b)** Promote a tested ad from the testing ad set into the winner ad set, duplicating by `object_story_id`. Nothing else. |
| **Propose** | Recommend with evidence, operator decides | Creative refresh, new angle, pausing on a soft signal, creating new ads from supplied assets, aligning attribution specs |
| **Escalate** | The advertiser decides, full stop | Ad-set budget size under ABO, new ad set, new campaign, targeting change, anything touching monthly spend |

**When in doubt it is Escalate.** A change classed one rung too cautiously costs
a message; one rung too liberally spends someone else's money. The full boundary
is in `references/paid-media-diagnostics.md` §8.

### Deleting is never available

No skill in this pack deletes an ad, ad set, campaign, creative or audience —
not on request, not after confirmation. Pausing achieves every legitimate goal
deletion would, and preserves the object's history for the next diagnosis. If an
operator asks for a deletion, pause instead and say why.

### Created entities stay PAUSED

Ads and ad sets are created `PAUSED` by the API and **stay that way**.
`ads_activate_entity` is never called by any skill in this pack. Activation is
the single call that starts spend, and it belongs to the operator in Ads
Manager.

This means a created ad is not a completed change — it is a change **waiting on
the operator**. Report it that way. A created-but-paused ad reported in the same
tone as an executed pause will eventually be skimmed past and sit dark for
weeks.

---

## Writes

Writes go through Meta's official MCP (`ads_update_entity`,
`ads_create_ad`), with these obligations. The AIO server
(`mcp-paid-media`) is read-only against Meta and has no ad-account write tools;
do not go looking for them there.

### What authorises a write

A write requires **all four**. Missing any one, the change stays a proposal.

1. **A finding** from `get_creative_verdicts` or a diagnostic skill — not a
   hunch, and not raw CPA.
2. **An Autonomous classification** under the boundary above.
3. **Explicit operator approval naming the specific change.** A general
   go-ahead does not authorise an unnamed item. See `meta-change-execution`
   for the approval contract.
4. **Live state re-verified** immediately before executing, because the account
   moves between proposal and execution and third-party apps write to these
   accounts.

### Obligations on every write

- **Verify by reading back** with `ads_get_ad_entities`. `success: true` alone
  is not proof.
- In the read-back, `active_errors` **absent** means the edit hit the live
  object; **present** means it landed on an unpublished draft and the change is
  not live.
- **Call `write_client_log` after any change.** Otherwise the next session
  starts from a state file that predates your change and will either redo the
  work or contradict it. A Slack post is not a substitute — Slack is not
  queryable by this framework.
- **Never batch.** One change, one verification, one log line. A batched write
  that half-fails leaves no clean rollback.

`meta-ads-change-proposal` remains draft-only by design — it is the proposal
surface. `meta-change-execution` is the only skill that executes.

---

## What this environment cannot do

Be honest about it rather than improvising:

- **No snapshot builds.** `get_dashboard` reads a stored blob. If it is stale,
  say so — do not present old numbers as current.
- **No state writes.** `write_client_log` appends to the log only. The `state`
  file is overwritten by a separate session, deliberately: a partial write would
  destroy context.
- **No git.** Deliver findings in the conversation, or as a Slack message where
  the dependent skill specifies one.
- **No asset upload from Drive or Slack to Meta.** Meta's upload tools take a
  publicly accessible URL, which neither Drive share links nor Slack
  `files-pri` URLs provide. Assets reach the ad account library by operator
  upload; skills join to them by name via `ads_get_ad_images` /
  `ads_get_ad_videos`. Where an asset returns `name: "untitled"`, the join
  cannot be made — ask rather than guess which file is which.
