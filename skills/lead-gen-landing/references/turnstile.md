# Cloudflare Turnstile on the landings

Turnstile stops bots from sending the form. It is set up by the tools; there
is nothing to configure by hand and no key to ask anyone for.

## How it is set up

- `landing_create_project` creates one Turnstile widget per client, named
  `lp-<client>`, and returns `turnstile_sitekey`. Call it again at any time:
  it keeps the widget's hostnames up to date.
- The **sitekey is public**: it goes in every page of that client. It is also
  returned by `landing_list` and `landing_publish_draft`.
- The **secret never leaves Cloudflare**: the tool copies it straight into the
  client Worker. Never ask the operator or the client for Turnstile keys.
- The widget accepts the client Worker's address, the drafts address and every
  subdomain connected with `landing_attach_domain` (the tool adds each one).
  Maximum 10 hostnames per client.

## What happens to a lead

| Where | Check |
|---|---|
| Draft page | No check: drafts record nothing anyway. |
| Live page | The client Worker asks Cloudflare whether the token is valid before the lead goes to the CRM. Invalid or missing → HTTP 403 `verification_failed`, nothing is sent. |
| Cloudflare's check is down | The lead goes through: a real lead is never lost to an outage. |
| `landing_test_submit` live | The server's own test lead passes with its private key. |

A token is valid for 5 minutes and can be used once.

## The page (copy exactly)

In `<head>`:

```html
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
```

Inside the `<form>`, just above the submit button:

```html
<div class="cf-turnstile" data-sitekey="<turnstile_sitekey>" data-appearance="interaction-only" data-size="flexible"></div>
```

`interaction-only` keeps it invisible for almost everyone; it shows a small box
only when Cloudflare needs the visitor to click.

In the submit handler:

```js
async function turnstileToken() {
  for (let i = 0; i < 20; i++) {            // wait up to 5 s, never longer
    const t = window.turnstile && window.turnstile.getResponse();
    if (t) return t;
    await new Promise((r) => setTimeout(r, 250));
  }
  return "";                                // send anyway: the server decides
}

const data = Object.fromEntries(new FormData(form));
delete data["cf-turnstile-response"];       // never send the widget's own field
// …consent, consent_text, page_url as in the form spec…
data.turnstile_token = await turnstileToken();
```

On the response:

- `200` → thank-you message and `lead_submitted`, as in the form spec.
- `403` with `verification_failed` → `window.turnstile.reset()`, re-enable the
  button, keep every field filled, and show: "We could not verify the
  submission. Please try again." (in the page's language).
- anything else → the usual failure message with the client's phone/email.

Keep the honeypot exactly as the form spec says and send its value as it is
(empty for people; the Worker silently drops a lead where it is filled).

## Privacy wording

Use the client's language. These are the texts in Spanish and English; adapt
the names, keep the meaning. Not legal advice: the client's legal adviser has
the last word, and the operator mentions that when sending the guide.

**1. Line under the consent checkbox** (small text):

- ES: `Este formulario está protegido por Cloudflare Turnstile para evitar envíos automatizados. <a href="https://www.cloudflare.com/turnstile-privacy-policy/" target="_blank" rel="noopener">Privacidad de Turnstile</a>.`
- EN: `This form is protected by Cloudflare Turnstile against automated submissions. <a href="https://www.cloudflare.com/turnstile-privacy-policy/" target="_blank" rel="noopener">Turnstile privacy</a>.`

**2. Paragraph for the client's privacy policy** (goes in the setup guide; the
client adds it to their own policy, which the landing links to):

ES:
> **Protección frente a envíos automatizados.** Para impedir que programas
> automatizados (bots) envíen nuestros formularios, utilizamos Cloudflare
> Turnstile, un servicio de Cloudflare, Inc. Al cargar la página y enviar el
> formulario, Cloudflare trata señales técnicas de tu navegador y dispositivo,
> como la dirección IP, el agente de usuario y datos de la conexión, con el
> único fin de distinguir a las personas de los bots. Estas señales no se usan
> para publicidad ni para crear perfiles. La base jurídica es nuestro interés
> legítimo en proteger el formulario y nuestros sistemas frente al abuso
> (art. 6.1.f del RGPD). Cloudflare trata estas señales por cuenta nuestra y,
> además, como responsable para mejorar su detección de bots. Cloudflare puede
> tratar datos fuera del Espacio Económico Europeo; en ese caso se aplican las
> garantías previstas en el RGPD. Más información en
> https://www.cloudflare.com/turnstile-privacy-policy/.

EN:
> **Protection against automated submissions.** To stop automated programs
> (bots) from sending our forms, we use Cloudflare Turnstile, a service of
> Cloudflare, Inc. When the page loads and the form is sent, Cloudflare
> processes technical signals from your browser and device, such as your IP
> address, user agent and connection data, only to tell people and bots apart.
> These signals are not used for advertising or profiling. The legal basis is
> our legitimate interest in protecting the form and our systems against abuse
> (Art. 6(1)(f) GDPR). Cloudflare processes these signals on our behalf and,
> as a controller, to improve its bot detection. Cloudflare may process data
> outside the European Economic Area, with the safeguards the GDPR requires.
> More at https://www.cloudflare.com/turnstile-privacy-policy/.

**3. Cookie banner and cookie policy** (goes in the setup guide):

- Turnstile is a security measure that the form needs to work. If the
  client's cookie banner blocks third-party scripts until consent, it must not
  block `challenges.cloudflare.com`: otherwise visitors who decline cannot
  send the form.
- If the client's cookie policy lists technical/necessary services, add
  Cloudflare Turnstile there as necessary (security, bot protection).

**4. Terms / legal notice:** nothing to add.

## Do not

- Do not put the sitekey of another client in a page (`landing_design_check`
  compares it with the client's).
- Do not block the submit button until the token arrives for more than 5 s.
- Do not say Turnstile "uses no cookies" or "stores no data": Cloudflare does
  not promise that in those words.
