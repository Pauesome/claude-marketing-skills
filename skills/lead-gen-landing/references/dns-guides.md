# Subdomain DNS guides

The client points a subdomain of their own domain (e.g. `ofertas.client.com`)
to the landing. They never move their domain or nameservers; they only add
records. `landing_attach_domain` returns the exact records; put those values
in the guide. Typical set:

| Type | Name (host) | Value | Purpose |
|---|---|---|---|
| CNAME | `ofertas` | `<CNAME target returned by the tool>` | Sends the subdomain to the landing |
| TXT | `<name returned by the tool>` | `<value returned by the tool>` | Proves the client owns it (only if returned) |

SSL is issued automatically once the CNAME is live. Usually minutes, up to a
few hours; DNS changes can take up to 24–48 h in rare cases.

**Write in every guide:**
- Use only the subdomain part as the name (`ofertas`), unless the provider
  asks for the full name (`ofertas.client.com`); the provider section says
  which.
- If a record with the same name already exists (A, AAAA or CNAME), it must
  be deleted first: a name can only have one CNAME and nothing else.
- Never change the domain's nameservers or the root domain (`@`) records.
- If the domain has **CAA** records, they must allow `letsencrypt.org`,
  `pki.goog` and `ssl.com`, or the certificate cannot be issued. If there are
  no CAA records, nothing to do.
- TTL: leave the default (or 1 hour / 3600).

Menu names below are as of 2026 and change; if a label differs, the client
looks for "DNS", "Zona DNS" or "Registros DNS" of the domain.

---

## IONOS
Login → **Dominios y SSL** → click the domain → **DNS** → **Añadir registro** →
choose **CNAME** → Nombre de host: `ofertas` → Apunta a: CNAME value → Guardar.
Repeat with **TXT** if a TXT record is returned. IONOS may warn about
replacing an existing record for that name: accept only for this subdomain.

## GoDaddy
Login → **Mis productos** → domain → **DNS** (Administrar DNS) → **Añadir nuevo
registro** → Tipo **CNAME** → Nombre `ofertas` → Valor: CNAME value → TTL
default → Guardar. Then TXT if returned.

## Hostinger
hPanel → **Dominios** → domain → **DNS / Nameservers** → **Gestionar registros
DNS** → Tipo **CNAME** → Nombre `ofertas` → Apunta a: CNAME value → Añadir
registro. Then TXT if returned. If the domain uses non-Hostinger nameservers,
the records go wherever those nameservers are managed.

## Arsys
Panel de control → **Dominios** → domain → **Gestión DNS** (or Zona DNS) →
**Añadir registro** → **CNAME** → Nombre `ofertas` → Destino: CNAME value
(some Arsys panels require a trailing dot: `target.example.com.`) → Guardar.
Then TXT if returned.

## Dinahosting
Panel → **Dominios** → domain → **Zona DNS** → **Añadir registro** → Tipo
**CNAME** → Nombre `ofertas` → Destino: CNAME value → Guardar. Then TXT if
returned.

## DonDominio
Panel → **Dominios** → domain → **Zona DNS** → **Añadir entrada** → **CNAME** →
Nombre `ofertas` → Valor: CNAME value → Guardar. Then TXT if returned. If the
domain uses DonDominio's "redirección/parking" on that subdomain, remove it
first.

## OVHcloud
Web Cloud → **Nombres de dominio** → domain → **Zona DNS** → **Añadir un
registro** → **CNAME** → Subdominio `ofertas` → Destino: CNAME value with a
trailing dot (`target.example.com.`) → Siguiente → Confirmar. Then TXT if
returned.

## Namecheap
Domain List → **Manage** → **Advanced DNS** → **Add New Record** → **CNAME
Record** → Host `ofertas` → Value: CNAME value → ✓ save. Then **TXT Record** if
returned.

## Cloudflare (client's domain on their own Cloudflare account)
Dashboard → domain → **DNS** → **Records** → **Add record** → Type **CNAME** →
Name `ofertas` → Target: CNAME value → **Proxy status: DNS only (grey
cloud)** → Save. Then TXT if returned (TXT records are never proxied).

## Squarespace / Wix / other site builders managing DNS
DNS settings of the domain (Squarespace: Domains → domain → DNS; Wix: Domains
→ … → Manage DNS records) → add the CNAME `ofertas` → CNAME value, then the
TXT if returned.

## Other / don't know
Generic instructions: find where the domain's DNS is managed (the provider
shown by a "whois" lookup or where the client bought the domain), add the
records from the table exactly, and send the operator a screenshot of the saved
records.

---

## Checking it works (put in Section 4 of the guide)
- After saving, wait 15 minutes and open `https://ofertas.client.com`.
- The operator runs `landing_domain_status`: `active` = done; `pending` = wait (up to a
  few hours); `error` = the tool gives the reason (wrong value, conflicting
  record, CAA blocking).
