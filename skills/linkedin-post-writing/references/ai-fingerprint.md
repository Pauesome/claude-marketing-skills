# AI Fingerprint Reference

LinkedIn's 360Brew model evaluates content for "genericness" using lexical diversity, structural patterns, and rhetorical tells. This file lists the patterns to scrub from drafts before delivering them.

## Vocabulary to avoid (English)

These words appear in LLM output at disproportionate rates compared to natural professional writing. Their presence is one of the strongest signals that a post is templated AI output.

**Tier 1 — strip on sight, almost never naturally appropriate in a LinkedIn post:**
- delve / delving
- tapestry
- realm
- landscape (metaphorical use, e.g., "the marketing landscape")
- ecosystem (outside literal tech context)
- paradigm
- multifaceted
- holistic
- transformative
- game-changer / game-changing
- revolutionize / revolutionary
- supercharge
- unlock (metaphorical, e.g., "unlock potential")
- embrace (metaphorical, e.g., "embrace change")
- foster (metaphorical)
- empower / empowerment
- elevate (metaphorical)
- navigate (metaphorical, e.g., "navigate the landscape")
- journey (metaphorical, e.g., "your growth journey")

**Tier 2 — overused, often replaceable with something more specific:**
- leverage (replace with: use, apply, tap)
- robust (replace with the specific quality you mean: reliable, well-tested, comprehensive)
- seamless (replace with: smooth, integrated, or just remove)
- impactful (replace with: useful, valuable, or describe the actual impact)
- crucial / vital / pivotal / paramount (overused intensifiers)
- key (when used as in "the key thing is...")
- cutting-edge / state-of-the-art / next-generation
- unparalleled
- bespoke (unless genuinely the right word in context)
- meticulous / meticulously
- comprehensive

**Tier 3 — context-dependent, but watch for patterns:**
- "It's important to note that..."
- "It's worth mentioning that..."
- "Needless to say..."
- "At the end of the day..."
- "The truth is..."
- "Here's the thing..."

## Vocabulary to avoid (Spanish)

The same patterns translate. Spanish LLM output has its own fingerprint:

**Tier 1:**
- potenciar (overused)
- impulsar (when used metaphorically, very overused)
- transformador / transformadora
- holístico / holística
- paradigma
- multifacético
- panorama (metaphorical, e.g., "el panorama digital")
- ecosistema (fuera de contexto técnico literal)
- abrazar (metafórico, "abrazar el cambio")
- empoderar / empoderamiento
- revolucionar / revolucionario
- navegar (metafórico, "navegar el panorama")
- viaje (metafórico, "tu viaje de crecimiento")

**Tier 2:**
- aprovechar (cuando se usa como "leverage")
- robusto / robusta
- integral (overused)
- innovador / innovadora (overused, almost always replaceable)
- estratégico / estratégica (vague when overused)
- vanguardia / a la vanguardia
- impactante / de gran impacto
- clave (cuando se usa como "the key thing is")
- crucial / fundamental / esencial (apilados)

**Tier 3 — phrases:**
- "En el mundo cada vez más [X]..."
- "En la era digital..."
- "Hoy en día..." (as a generic opener)
- "Es importante destacar que..."
- "Cabe mencionar que..."
- "Sin duda alguna..."
- "En un entorno tan cambiante..."

## Vocabulary to avoid (Catalan)

Mirror the Spanish list with Catalan equivalents:

**Tier 1:**
- potenciar
- impulsar (metafòric)
- transformador / transformadora
- holístic / holística
- paradigma
- multifacètic
- panorama (metafòric)
- ecosistema (fora de context tècnic)
- abraçar (metafòric)
- revolucionar / revolucionari
- navegar (metafòric)

**Tier 2:**
- aprofitar (com a "leverage")
- robust / robusta
- integral (sobreutilitzat)
- innovador / innovadora
- estratègic / estratègica (vague)
- d'avantguarda
- impactant
- clau (com a "the key thing is")
- crucial / fonamental / essencial (apilats)

**Tier 3 — phrases:**
- "En un món cada vegada més [X]..."
- "Avui en dia..." (com a obertura genèrica)
- "Cal destacar que..."
- "Val la pena esmentar que..."
- "Sens dubte..."

## Structural tells

These are the structural patterns that flag a post as templated, regardless of vocabulary:

1. **Uniform sentence length.** Real human writing has rhythm: short. Then medium-length. Then occasionally a longer sentence with multiple clauses that earns its length. LLM output tends toward consistent medium-length sentences. Vary deliberately.

2. **Three-item parallel constructions everywhere.** "Faster, better, cheaper." "It's clear, concise, and compelling." Used once, fine. Used in every other sentence, fingerprint.

3. **The em-dash insertion.** LLMs love em-dashes — used to insert a smooth aside — in a way that feels natural — until you notice every paragraph has one. Use sparingly.

4. **Predictable transitions.** "However," "Moreover," "Furthermore," "Additionally," "In conclusion," "Ultimately." Real writing uses transitions, but more varied ones — and often no transition at all, just a paragraph break.

5. **The "rule of three" listicle skeleton.** "Here are 3 things I learned. 1. ... 2. ... 3. ..." Saturated structure.

6. **Problem → Solution → Takeaway at every level.** A post can have this arc, but if every paragraph also has it, the structure feels mechanical.

7. **The neat closing bow.** "And that's why X is the future." "And this is the lesson I'll carry forward." Real reflections trail off, qualify themselves, or end with genuine uncertainty.

8. **Uniform paragraph length.** All paragraphs being roughly equal length is a tell. Vary — sometimes one line, sometimes three.

## Rhetorical tells

1. **Restating the hook in different words at the close.** "I started by saying X. And as we've seen, X really does matter." Mechanical.

2. **Hedging filler.** "It's important to note..." "It's worth mentioning..." "I'd be remiss not to..." These add no information and signal templated output.

3. **The motivational closer.** "Keep pushing." "Stay curious." "Onwards and upwards." Almost always feels grafted on.

4. **Empty stakes.** "This could change everything." "The implications are enormous." Without saying *for whom* or *how*, this is filler.

5. **The false confession.** "I'll be honest..." or "Let me be vulnerable for a moment..." followed by something completely uncontroversial. Real vulnerability has actual stakes.

## Quick self-check before delivering

Read the draft aloud. If it sounds like:
- A TED-talk opening — rewrite the hook
- A LinkedIn carousel from 2022 — rewrite the structure
- A motivational quote book — strip the closing
- A press release — add specifics and personal voice
- Something a "professional" character in a movie would say — rewrite for plain speech

If it sounds like the user actually talking to a colleague over coffee about a specific situation, ship it.
