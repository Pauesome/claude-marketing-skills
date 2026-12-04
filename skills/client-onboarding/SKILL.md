---
name: "client-onboarding"
description: "Set up or check a client's wiring on the server: Slack channels (daily, approvals, studio), brand terms, offline conversions (CRM stages → Google/Meta) and the daily jobs. Use when the operator says 'onboard <client>', 'add a new client', 'set up Slack for <client>', 'what's missing for <client>', or after he creates channels for a client. You check and prepare; the operator applies config changes on the server."
---

> **Running on the ops bot.** Tools are `mcp__paid_media__<name>`. English only.
> **You cannot edit client config or create Slack channels.** Client files live in `<secrets-dir>/clients` (root-owned, the ops bot has no access, on purpose). Your job: find what's missing, prepare the exact command for the operator, and verify after he runs it.

# Client onboarding

## 1. Check what exists
1. `list_clients` → the client ID exists? If not: stop — a new client file is created by the operator with Claude (needs credentials).
2. `get_client_context` → `channels` (daily / approvals / studio) and `brand_terms`.
3. Report a checklist, one line each, ✅ / ❌:
   - **Daily channel** — digest, anomalies, summaries.
   - **Approvals channel** — every proposal, every platform; the operator approves in threads. Must differ from daily.
   - **Studio channel** — creative briefs, drafts, Drive links, landing drafts.
   - **Bots invited** — the paid-media bot and the ops bot must be members of all three (try `send_slack_message` with a one-line "✅ connected" to each, passing `channel_id`; a failure = not invited).
   - **Brand terms** — the client's own brand words only (see rules below).
   - **Offline conversions** — `get_google_ads_conversion_actions`: actions of type *Import from clicks* (type 7) that match the client's CRM stages; Enhanced Conversions for Leads on and terms accepted.
   - **Daily job** — the client appears in the 07:30–08:30 daily digest (ask the operator if unsure; you can't see systemd).

## 2. Prepare the command for the operator
Collect the channel IDs from the operator (channel details → bottom). Then give them exactly this, filled in, as one block:

```bash
sudo python3 - <<'PY'
import json
cid = '<client_id>'
p = f'<secrets-dir>/clients/{cid}.json'
d = json.load(open(p))
d.setdefault('slack', {})['channel_id'] = '<DAILY_ID>'
d['slack']['studio_channel_id'] = '<STUDIO_ID>'
d.setdefault('changes', {})['approvals_channel'] = '<APPROVALS_ID>'
d['brand_terms'] = [<'term', ...>]
json.dump(d, open(p, 'w'), indent=2, ensure_ascii=False)
print(cid, 'ok')
PY
sudo systemctl restart mcp-paid-media
```
Leave out any line whose value the operator didn't give (never put a placeholder in the file).

## 3. Verify
After the operator says it's done: `get_client_context` again and show the `channels` and `brand_terms` fields as returned. Then post "✅ connected" once in each channel.

## Brand-term rules
Brand terms are protected: never added as negatives, never proposed as new keywords, and a keyword made only of brand-term words is treated as brand.
- Use the **distinctive** brand words and domain spellings: `saasco`, `saasco.com`, `saasco com`.
- If the brand name is also a **common word** (e.g. *habitación*), use only the domain forms (`habitacion com`, `habitacion.com`) — the bare word would protect every generic search containing it.
- Don't add brand + product combinations (`leadgenco Product B`): the bare brand word already covers them, and the product words would become "brand" too.

## Offline conversions (prepare, don't enable)
For each CRM stage the dashboard uses, propose which Google action (type *Import from clicks*) and which Meta event name it maps to, and ask the operator to confirm. Only stages that convert within the click lookback window (90 days on Google, 7-day click on Meta) are worth sending. The operator applies the config with Claude; new clients start with one shadow run.
