# Design floor — landing pages

Condensed from Impeccable (Paul Bakaus, Apache 2.0) for paid lead-gen pages.
The brief and the client's brand override anything here. Your own habits do
not.

## Choosing the direction

- **Colour strategy first, colours second.** Pick one: Restrained (neutrals +
  one accent), Committed (one saturated colour covers 30–60% of the page),
  Full palette (3–4 named roles), Drenched (the page surface is the colour).
  Landing pages may use the bolder strategies. Brand colours are binding.
- **Light or dark** comes from the visitor's scene (who, where, what light),
  written as one sentence. Never from the category.
- **Fonts with a point of view.** Avoid these unless the brief names them:
  Fraunces, Playfair Display, Cormorant, Lora, Crimson, Newsreader, Syne,
  Space Grotesk, Space Mono, IBM Plex, Inter as display, DM Sans, DM Serif,
  Outfit, Plus Jakarta Sans, Instrument Sans. Never a system font (Arial,
  Impact) as the display face.
- **Avoid the three AI looks** unless the brief asks for them: cream ground +
  serif display + terracotta accent; near-black + one neon accent + glow;
  editorial hairlines + italic serif + tiny tracked mono labels. If someone
  could guess the look from the client's sector alone, rework it.
- **The first viewport is a thesis.** Show the offer working (the calculator,
  the result, the product), at real size. If a visitor left after one screen,
  they should remember a specific thing, not a mood.

## Never do

- A label/eyebrow above a heading. The heading stands alone.
- Same-size cards (icon + heading + text) as the page structure. No cards
  inside cards.
- The "big number + small label + stats row" hero template.
- Section numbers (01 / 02 / 03) unless the order itself matters to the reader.
- Gradient text. Decorative glass/blur. A coloured left/right border thicker
  than 1px on cards or callouts. Hard offset shadows (`4px 4px 0`).
- Emoji or unicode symbols as icons. Use one icon set or hand-drawn SVG, one
  stroke weight.
- Monospace as a "technical" costume.
- Em dashes, if the brief's tone section says to avoid them.
- Modals, popups, exit-intent, countdowns that are not real.

## Always check (in the screenshots, not in your head)

- **Contrast:** body text ≥ 4.5:1, large text ≥ 3:1. On coloured surfaces,
  tint secondary text from the surface colour, never plain grey.
- **Type:** body line length 65–75 characters; display ≤ 6rem; letter-spacing
  not tighter than −0.04em; clear size and weight steps; real copy fits at
  390px and 1440px with no overflow.
- **Spacing:** one spacing scale for the whole page; more space above a
  heading than below it; tight groups, generous separation between sections.
- **States:** hover, focus (visible ring on every interactive element),
  disabled, loading, error, success — especially on the form.
- **Browser details:** text selection colour, caret colour and focus rings
  themed from the palette.
- **Motion:** at most one authored moment, eased out, content visible without
  it. Respect `prefers-reduced-motion`.
- **Copy:** the brief's own words. Buttons say what happens ("Calcular mi
  renta", not "Enviar"). Errors say what went wrong and how to fix it.
- **Coverage:** every required brief item is on the page and findable in a
  few seconds.
- **Speed:** one file, no framework, images sized for their slot, fonts limited
  to the weights used. Target LCP < 2.5 s on a mid-range phone on 4G.
