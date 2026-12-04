# CRM connection guides

The landing's `/api/lead` endpoint sends each lead straight to the client's
CRM, retries on failure, and if it still fails emails the lead to the
client's failure contact (and alerts the operator without personal data). Nothing is
stored on our side.

Use the section matching the client's CRM to write Section 2 of the client
guide. Every guide includes the **common part** below plus the CRM section.

**Which connection the server supports today:** HubSpot, webhook and email
only are built first. For any other CRM, use the webhook route (Zapier / Make
into the CRM) until a direct connector exists; say so in the guide.

API details change; when the client follows a guide, the CRM's current
documentation wins over this file.

---

## Common part (every CRM)

**1. Properties to create in the CRM, on the record that receives the lead**
(contact, lead or deal — whichever the client's pipeline starts from). Text
fields unless noted:

| Landing field | CRM property to create (suggested name) |
|---|---|
| utm_source | utm_source |
| utm_medium | utm_medium |
| utm_campaign | utm_campaign |
| utm_content | utm_content |
| utm_term | utm_term |
| fbclid | fbclid |
| gclid | gclid |
| landing_version | landing_version |
| consent (checkbox) | marketing_consent (yes/no) + consent_timestamp (date-time) |

Plus one property per form field that the CRM does not already have.

If the client's process copies UTMs from the contact to a deal (or similar),
**every UTM above must be copied, including utm_content**. A missing
utm_content breaks per-ad reporting.

**2. Field map table** — write one row per form field and hidden field:
`Form field → CRM property → example value`.

**3. Test** — the operator submits a test lead marked `TEST`; the client finds it in the
CRM with every field and UTM filled, then deletes it.

---

## HubSpot (direct, built first)

- **Connection:** HubSpot Forms submission API. Needs no secret token: only the
  **portal ID** and the **form GUID**.
- **Client creates:** a HubSpot form (Marketing → Forms) containing every
  property from the field map, including the hidden UTM properties. The form
  is never embedded anywhere; it only receives our submissions.
- **Client sends the operator:** portal ID and form GUID (both visible in the form's
  URL / share options). Not secret; email or chat is fine.
- **Consent:** map the landing's checkbox to the form's GDPR consent options.
- **Pipeline:** if the client creates deals from form submissions (workflow),
  check the workflow copies all UTM properties to the deal.

## Webhook — Zapier / Make (works with any CRM)

- **Connection:** the landing posts each lead as JSON to the client's webhook
  URL. The client's automation creates the record in their CRM.
- **Client creates:** a Zap ("Webhooks by Zapier → Catch Hook") or a Make
  scenario ("Custom webhook") ending in "Create lead/contact" in their CRM,
  mapping every field from the field map.
- **Client sends the operator:** the webhook URL. Treat it as a secret: it goes to the operator
  directly (not in a shared channel); the operator adds it on the server.
- **Payload fields:** every form field plus `utm_*`, `fbclid`, `gclid`,
  `landing_version`, `consent`, `consent_timestamp`, `submitted_at`, `page_url`.

## Email only

- **Connection:** each lead is emailed to the client's lead address. No CRM.
- **Client creates:** nothing. Recommend moving to a CRM or webhook: email
  leads cannot be tracked to ads reliably.

## Salesforce (via webhook today)

- **Direct option later:** Web-to-Lead (needs the org ID; Setup → Web-to-Lead).
- **Today:** webhook route into Salesforce "Create Lead". UTM fields as custom
  Lead fields (`utm_source__c`, …). Lead Source picklist value for the
  campaign.

## Pipedrive (via webhook today)

- **Direct option later:** API token (secret, added by the operator on the server),
  creates Person + Lead.
- **Today:** webhook route into Pipedrive "Create Person" + "Create Lead".
  UTMs as custom fields on the Lead (or Person).

## Zoho CRM (via webhook today)

- **Direct option later:** Zoho Web-to-Lead form or the API (OAuth).
- **Today:** webhook route into Zoho "Create Lead". UTMs as custom Lead fields.

## ActiveCampaign (via webhook today)

- **Direct option later:** API URL + API key (secret, added by the operator), contact
  sync.
- **Today:** webhook route into "Create/Update Contact". UTMs as custom contact
  fields; add a tag per landing (`lp-<slug>`).

## Brevo (via webhook today)

- **Direct option later:** API key (secret, added by the operator), create contact.
- **Today:** webhook route into "Create/Update contact". UTMs as contact
  attributes (Brevo attribute names are UPPERCASE, e.g. `UTM_SOURCE`); add the
  contact to a list per landing.

## Clientify (via webhook today)

- **Direct option later:** API token (secret, added by the operator), create contact.
- **Today:** webhook route into "Create contact". UTMs as custom fields; tag
  per landing.

## Walcu (via webhook today)

- **Today:** webhook route; confirm with the client how Walcu accepts external
  leads (their integration or API). UTMs as lead fields if Walcu supports
  custom fields, otherwise in the lead's notes.

## Other / don't know

- Ask the operator to find out the CRM. Until then, offer the webhook route or email
  only, and say in the guide that the connection step is pending.
