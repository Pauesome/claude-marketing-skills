---
name: "meta-account-review"
description: "The recurring Meta Ads account review — analyse the account against the framework, then post a numbered set of proposed changes to the client's Slack channel for operator approval. Produces proposals only; it never executes anything. Use this whenever the user asks for the account review, the Monday or Thursday review, the regular or scheduled Meta check, \"what should we change this week\", \"run the review on a named client\", or when a scheduled task fires for a Meta account. Use it even when the request is casual (\"give the account a look\", \"anything to change on Meta?\") — the value is in walking the same evidence path every time, so a one-off eyeball is exactly the case where it is most useful. For executing changes the operator has already approved, use meta-change-execution instead."
---

# Meta Account Review

The recurring pass. Its output is one Slack message the operator can act on
without opening Ads Manager, and a set of proposals precise enough to execute
verbatim afterwards.

**This skill never executes a change.** It analyses and proposes.
`meta-change-execution` executes, in a separate run, after approval.

## Precondition — the framework

This skill applies the method in **`meta-ads-framework`**. Load it first.

**If `meta-ads-framework` is not available, stop and say so.** Reviewing an
account without the action boundary produces generic best practice, which
contradicts these accounts in load-bearing ways.

Read `paid-media-diagnostics.md` (§7 statistical hygiene, §8 action boundary)
and `creative-verdicts.md` (the six input traps) before interpreting anything.

## The north star — read this before any number

The decision metric is **HubSpot leads and cost per HubSpot lead** (for LeadGenCo,
the deal "Lead" stage — the event Meta calls Contact). Meta's own conversion
count and CPA are **secondary**: Meta's deduplication makes its CPL wrong, and
Meta does not attribute the Contact event to ads. HubSpot leads are joined to
Meta spend through the UTMs (`utm_campaign` = ad-set name), so they exist per
**ad set**; per **ad** they exist only once ads carry `utm_content={{ad.id}}`.

Consequences for every run:

- Account and ad-set judgements use cost per HubSpot lead.
- Ad-level kill/scale verdicts still run on Meta-reported conversions (the
  Poisson bands), and ad-level fatigue is CTR-based, until the per-ad join
  exists. Label them as Meta-based in the report; never present them as CRM.
- Where the two disagree (an ad set Meta calls cheap but HubSpot calls
  expensive), HubSpot wins and the disagreement is a finding.

## Step 0 — preflight, before any analysis

Two checks, both cheap, both of which invalidate the whole run if they fail.
Doing them first costs two calls; doing them last wastes the whole run.

1. **`get_client_context`** — resolve `client_id` → `ad_account_id` and read
   `slack.channel_id`. No ad account ID is a hard stop. No channel ID means the
   review has nowhere to go: run the analysis if the operator is present and
   present it in chat, but do not hunt for a channel by name. A fuzzy name
   match is how one client's account state ends up in another client's channel.

2. **Confirm the channel is reachable.** The agency bot must be a member of the
   channel, and on a private channel it will not be until someone runs
   `/invite`. `slack_search_channels` can see channels the bot cannot post to,
   so seeing the channel is not evidence of being able to post to it. The cheap
   check is `slack_read_channel` on the configured ID; if it fails, stop and
   tell the operator to invite the bot rather than running an analysis that
   cannot be delivered.

## The evidence path

**One call: `get_review_digest`** for the review window (default: the last 7
complete days). It packs the authorities — it does not replace them — into one
compact response. Read its sections in this order; each answers a question the
next one depends on, so skipping ahead produces conclusions that cannot be
audited.

**1. `last_review_entries`** — what last week decided. A proposal that
contradicts a recent deliberate decision is a mistake, not an insight. Where
the log and the live account disagree, the account wins and the disagreement is
worth reporting. The entries are trimmed; if a decision you need is cut off,
read it in full with `get_client_context`.

**2. `changes`** — what changed in the window, before the numbers. Most
surprising movements are an edit with a timestamp rather than a market effect.

- `learning_resets` lists objects that restarted learning: framework rule 7
  means **no action proposals** on those this run, whatever the verdicts say.
- `by_object` groups edits per object with who made them and through which
  app. An edit nobody on the team made is a finding in its own right — except
  HubSpot Ads, which adds its own tracking parameters to every new or edited ad
  (operator decision, 2026-10-07). That is expected and is never a finding.
- Housekeeping is counted in `noise_counted_not_listed`, not listed: Meta's own
  (billing, auto-created audiences, review-status flips) and HubSpot Ads UTM
  tagging. Do not report it.
- If `retention_boundary_suspected` is true, or `events` is below
  `matching_count`, the log is a partial view and the report says so.

**3. `north_star` and `adsets`** — the decision layer.

- `north_star.meta_total` is the account's HubSpot cost per lead, last 7 days
  vs the 7 before. It frames the analysis; it is not printed in the message.
- Each ad set carries `hubspot` (leads, spend and cost per HubSpot lead for
  both weeks, and a status: fatigued at +25% cost per lead, watch at +10%,
  judged only with 25+ leads in each week, otherwise insufficient). Read
  `reason` on every `insufficient`; never roll it into "healthy".
- The rest of each ad set is structure and learning economics: budget, bid
  strategy, what it optimises for, learning status, last significant edit,
  `permanently_limited`, overlap, frequency, and Meta's own spend and
  conversions (secondary).
- **A fatigued ad set is a creative-refresh finding** for that ad set, not a
  kill: brief a new execution for its audience, and say which ads currently
  carry it (`concentration.top_ad`). Fatigue is a replacement trigger, never a
  kill trigger.
- `overlaps_with` pairs ad sets fishing the same audience. The framework's
  functional splits are intentional — report overlap, do not propose merges
  unless the framework says so.

**4. `ads`** — the sole authority on kill / hold / scale.

Never recompute or override these verdicts. Read all four of
`target_source`, `conversion_basis`, `active_only` and the window before using
any verdict, because each changes what the verdict means. They do not get their
own lines in the Slack message; they go into the proposal line they qualify:

- `target_source: blended` means SCALE reads "better than your own average",
  not "better than your goal". Roughly half the estate sits either side by
  construction. Every kill or scale proposal built on a blended target says so
  in its own line.
- `conversion_basis: Meta-reported` — these verdicts inherit Meta's
  deduplication problem. Label them as Meta-based until the per-ad HubSpot join
  exists.
- `active_only: true` means paused ads are invisible. If
  `coverage_of_adset_spend_pct` is below 80%, say so under *Could not check*
  so nobody reads the verdict set as account-wide.
- `rows` holds the material ads (any kill/scale zone, any fatigue flag, or at
  least 3% of verdict spend); `tail` summarises the rest. If a proposal needs a
  tail ad, call `get_creative_verdicts` for it.
- Count `insufficient` in `fatigue_summary` explicitly. Rolling it into "no
  fatigue detected" is the commonest way this produces a falsely clean report.
- Where a fatigue flag sits on a lopsided split — a large `impressions_recent`
  against a tiny `impressions_prior` — the decay is measured against almost
  nothing. Report it as provisional.
- Every row names its ad set (`adset`). The same creative in two ad sets is
  two decisions; never merge them.

**5. `true_cost`** — platform-level true cost from the CRM reconciliation
(trailing window of its own snapshot). Use it for any statement about budget or
channel mix; it is valid at platform level only, never pushed down to ad set or
ad.

**6. `could_not_check` and `not_included`.** Anything listed there was not
covered and goes in the report's *Could not check* line. Then run
**`ads_get_errors`** at account level (official Meta connector) for delivery
blocks — the digest does not include them. An empty result is "checked, clean";
a failed call is "could not check". Those are different lines.

**If `get_review_digest` itself fails**, fall back to the individual tools in
the same order — `get_client_context` log entries, `get_meta_change_history`
(account level; scoping by `object_ids` fails on at least one account),
`get_meta_adset_performance`, `get_creative_verdicts`, and `get_dashboard` with
`section="reconciliation"` — and say in the report that the digest was
unavailable.

## Turning findings into proposals

Hand each finding to **`meta-ads-change-proposal`** rather than re-deriving the
proposal format here. That skill owns the classification, the exact arguments,
the rollback and the re-verification step. Use IDs, not names, in the
proposal's arguments — names get renamed; the digest carries both.

Three things this skill adds on top.

**Number every proposal, sequentially, starting at 1.** The number is the
approval handle — `meta-change-execution` acts on numbered items and nothing
else. An unnumbered proposal cannot be approved and will be skipped.

**Order by class: Escalate, then Propose, then Autonomous.** The decisions that
are the operator's come first, because those need their attention. Autonomous
items are the ones that will actually execute on approval, so they go last
where they can be scanned quickly.

**State the second-order effect of a pause.** Removing a weak ad does not move
an ad set to the average of what remains — spend reallocates and the auction
re-prices. In practice a kill often *raises* concentration, because what is
left is the incumbent that already held most of the delivery. Do not compute
it: `ads.pause_impact` has it for every KILL ad, paused alone and with all the
set's KILLs together — the share of conversions and spend it removes, the ad
that carries the set afterwards with its own zone, and five flags:
`removes_top_ad`, `successor_is_kill`, `successor_unjudgeable`,
`no_scale_left`, `set_left_empty`. Every pause proposal states the raised flags
in its own line, labelled Meta-based (zones and shares are Meta-reported
conversions, so `successor_is_kill` means Meta rates the successor as weak too,
not HubSpot). `top1_after` is a lower bound: the incumbent usually absorbs more
than its share. An operator approving a correct kill deserves to know it makes
the ad set more fragile, not less.

### Concentration is a standing report line

Report `top1_share` per ad set every run, in the ad-set block, not only when
something looks wrong. It is the blast radius of one disapproval, and the
operator wants to know it *before* it matters. Ad-ID concentration is a lower
bound under Andromeda, since visually similar ads share a retrieval ticket.

### Silence is a valid output

An agent that finds something every run is miscalibrated. If nothing clears the
gate, post the null explicitly so the run is known to have happened.
"Reviewed, nothing to change, here is the state" is a complete and useful
result, and it is what earns trust in the runs that *do* propose something.

Do not pad a quiet week with marginal proposals to look busy.

## The Slack message

Post to `slack.channel_id` with **`mcp-paid-media:send_slack_message`** — it
posts as the bot and returns the `ts` the execution run needs. Do not use the
Slack connector's send; posting as the operator collapses the author
discriminator the loop depends on.

This message is the point of the run, so it goes out without asking — but only
to the configured channel, and only if the analysis completed.

**Record the returned `ts` and permalink in the client log.** They are how a
later run finds this thread, and how a log entry links back to the decision.

Keep it scannable. The operator reads this on a phone.

```
*Meta review — [client] — [window]*

*Ad sets* (cost per HubSpot lead, 7d vs prior 7d)
• [ad set] — €[prior] → €[recent] ([±x]%) — [status] — top1 [share]

:red_circle: *Needs your call*
1. [entity] — [change] — [why, one line] — [expected effect]

:large_blue_circle: *Recommended*
2. [entity] — [change] — [why, one line]

:white_check_mark: *Ready to execute on your go-ahead*
3. [entity] — [change] — [why, one line] — [second-order effect] — [rollback]

*Could not check:* [anything that failed, or "nothing"]

Reply with the numbers you approve. Nothing has been executed.
```

Rules for the message:

- **The closing line is mandatory and never softened.** The reader must never
  be able to conclude something has already happened.
- **The template, filled in, and nothing else** (operator decision, 2026-10-07). English
  only. Nothing before the title or after the closing line; ad-set bullets in
  the exact template shape (no HHI, no notes or explainer paragraph under the
  block); a section with no proposals is left out, heading included;
  *Could not check* is one short line.
- **One line per proposal.** The full proposal block lives in the session, not
  in Slack. If the operator wants detail they will ask.
- **Lead with HubSpot, not Meta.** The ad-set block, on cost per HubSpot
  lead, is the first thing the operator reads. No account-level headline lines,
  and no *Holding* or *Watching* sections (operator decision, 2026-10-06): what is
  deliberately not acted on stays out of the message. Anything that matters
  enough to mention becomes a numbered proposal; everything else is silence.
- **Meta-based figures are labelled where they are used.** A kill or scale
  proposal says "Meta-based" and, if the target is blended, "vs blended
  target" in its own line.
- **Name what could not be checked.** A silent gap reads as "covered
  everything", and this framework's failure mode is empty results that flatter
  the account.
- **Never include a proposal that was not classified.** An unclassified change
  is an unattributed decision.

## Hard rules

- **Never execute.** No `ads_update_entity`, no `ads_create_ad`, no
  `ads_activate_entity`. This skill's only write is the Slack post.
- **Never post to a channel that is not in config.** Absent config means
  present in chat instead.
- **Never propose from raw CPA**, Meta's or HubSpot's. The level axis owns
  kill/scale (framework rule 3); the ad-set HubSpot trend informs creative
  refresh and budget escalations, never an ad kill.
- **Never propose action on an ad set in learning or with a learning reset in
  the window** (framework rule 7) — report its status and move on.
- **Never present an Escalate item as your decision.** "I recommend X, your
  call" is correct; "doing X" is not.
- **A partial fetch stops the run.** Truncated data understates spend and
  flatters CPA. If the digest reports a partial change log, a warning on the
  verdicts, or a north star the snapshot could not supply, say what failed
  rather than analysing around it.