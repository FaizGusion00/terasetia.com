# terasetia.com v3 — research and art direction

Why v3 exists: v2 (278c40b) was the old page re-skinned. Same section order, same card-and-screenshot rhythm, hero = a static screenshot, motion = fade-ins. v3 starts from a blank page.

**Method and honesty note.** The patterns below come from the pages as I know them (live behaviour, DevTools-visible technique) plus the fetched competitor/craft notes saved earlier in `research-notes/`. Marketing pages of these sites are JS-rendered, so a text fetch cannot show motion; I did not re-fetch them for v3 and the technique names are what I recognise from using the sites, not scraped values. Nothing here is copied; we steal *ideas* and re-draw them.

## Patterns we steal (10 references)

| # | Reference | Pattern | Why it fits Terasetia | How we build it (no framework) |
|---|---|---|---|---|
| 1 | **Linear** | Near-black hero with a soft coloured glow; huge tight-tracked headline; product UI *is* the hero visual; sections alternate dark/dark with thin hairline borders | Dark hero makes the WhatsApp green feel premium instead of "default" | Radial-gradient glow mesh layers drifting by `transform`; 1px `rgba(255,255,255,.08)` borders; type ≥ 64px desktop, tracking −0.04em |
| 2 | **Vercel** | Sticky header that becomes a compact blurred bar on scroll; grid-line background fading out by mask; tight monospace-ish labels | Gives structure/"engineered" feel to an automation product | Header morphs from full-width transparent to floating dark pill (`transform:scale` + opacity pseudo-bg); `mask-image` radial fade on a CSS grid |
| 3 | **Stripe** | Animated gradient mesh hero, product mock-ups assembled from real HTML (not images), numbers counted up, long-scroll storytelling with pinned visual | Our best proof is "see the system working" — live HTML UI beats a screenshot | Hero demo is DOM + CSS transitions on a JS timeline; counters with rAF; pinned stage |
| 4 | **Raycast** | Cursor-following spotlight on feature cards, keyboard-key chips, glass cards on dark, marquee of integrations | Bento cards that "light up" under the pointer feel alive but cost nothing | Spotlight = absolutely positioned radial blob moved with `translate3d` from pointer coords (compositor only) |
| 5 | **Framer** | Scroll-linked reveals with staggered children; big editorial type that fills in word by word as you scroll; tilt-on-hover browser frames | The problem statement ("berapa banyak peluang terlepas…") lands harder as a scroll-filled sentence | Words wrapped in spans; opacity driven by scroll progress variable; cards tilt with `perspective` + `rotateX/Y` |
| 6 | **Intercom / Fin** | Hero shows the AI *conversation itself*, typing indicator, answer cards appearing inside the chat; calm light section after a dark hero | Directly our story: customer asks → TeraAI answers → order lands | Typed bubbles (invisible remainder keeps bubble size stable ⇒ no reflow), order card pop, toast |
| 7 | **respond.io / Wati** (direct competitors) | Outcome headline, free-trial CTA + demo/WhatsApp CTA, pricing table with plan comparison, "Meta fees are separate" disclosure | Table-stakes for the category; our edge is BM-first + RM prices + honest fee block | Real comparison table (rows × Free/Pro) with Pro column highlighted by animated gradient border |
| 8 | **Attio** | Sticky scroll storytelling: left rail steps highlight while the right-hand UI swaps; thin progress line | "Cara berfungsi" is a 4-step journey — perfect for pinned steps | Section `height:400vh` with sticky stage; JS maps scroll progress → active step; panels cross-fade (opacity/transform only) |
| 9 | **Cal.com** | Plain, confident light sections with large numerals and generous whitespace after dark hero; social proof as pull-quote cards | Rest for the eye between dark sections; "proof" without logos | Light `#f6f8f7` sections, 12-col editorial grid, pull-quote cards made from *verifiable facts only* |
| 10 | **Notion / Resend** | Marquee of capability chips, button with rotating conic gradient border ("shimmer") | Cheap, high-impact CTA emphasis | `::before` conic-gradient rotated with `transform`, masked by inner fill |

## Rules we adopt across the whole page
1. **One hero idea** — a live product scene, not a picture of one.
2. **Dark ↔ light rhythm**: dark hero → light problem → dark story → light features → dark TeraChat → light setup → dark pricing → light FAQ → dark final CTA/footer. Never two same-tone sections with identical layout in a row.
3. **Big editorial type**: H1 clamp(2.6rem → 5.6rem), H2 clamp(2rem → 3.6rem), 1.05–1.1 line-height, negative tracking; body 17–18px.
4. **Motion budget**: only `transform` and `opacity` are animated. IntersectionObserver for reveals; rAF-throttled scroll for pinned story / word fill; CSS `animation-timeline` for the scroll progress bar where supported. Everything off or static under `prefers-reduced-motion`; hover effects only on `(hover:hover) and (pointer:fine)`; ambient animations pause off-screen and on coarse pointers.
5. **Honest proof only**: facts from the product and the company record (official WhatsApp Business API, Tera Digital Solution 202603143392, RM0/RM199, WhatsApp support). No logos, testimonials, ratings or user counts. The demo chat is labelled *Contoh paparan* (example).
6. **Perf**: no images in the hero (demo is DOM) ⇒ LCP is text; font preloaded; screenshots below the fold lazy AVIF/WebP; JS split — core first, English dictionary lazy.

## Art direction — "Midnight Emerald"
- **Dark**: `#04110d` base, emerald glow `#10b981 → #0a946e`, a secondary teal/lime accent `#a3e635` used sparingly for "money / won" moments. Hairlines `rgba(255,255,255,.08)`.
- **Light**: warm off-white `#f6f8f6`, ink `#07130e`, cards white with 1px `#e3ebe6` borders and long soft shadows.
- **Type**: Plus Jakarta Sans variable (already self-hosted, 27 KB, preloaded): 800 weight display with −0.045em tracking, 500 body.
- **Signature**: the green T-mark glowing under the hero demo; gradient-border shimmer CTA; spotlight bento; pinned story.
- **Tone**: confident, local (BM first), plain words. Mobile is the primary canvas (most Malaysian SMB owners arrive from a phone).

## What changes vs v2 (so "re-skin" cannot be said again)
| | v2 | v3 |
|---|---|---|
| Hero | static dashboard screenshot + 2 floating cards | live typed WhatsApp chat → order card → toast → pipeline card moves to Won, loops |
| Section order | trust strip → use cases → pain → journey (dark) → bento → app → setup → pricing → FAQ → CTA | hero → capability marquee → scroll-filled problem + proof facts → pinned 4-step story → bento → TeraChat → setup timeline → pricing comparison → FAQ → animated CTA |
| Motion | fade-up reveal, hover lift | stagger reveals, pinned storytelling, word-fill, counters, marquee, tilt+spotlight, conic shimmer, magnetic buttons, morphing header |
| Pricing | two cards | comparison table + highlighted Pro, fee glossary |
| Header | glass bar | transparent → floating pill |
