# RapidXAI — Premium WHITE Landing Page (v2.1)

WHITE premium landing page for RapidXAI. v2 was dark (11 Jun AM); same day Shreyas redirected: "the main crux is the website needs to be white" + verticals in the nav. Rebuilt white, kept the premium interactions. Older light site still at `~/iCloud/website/rapidxai-site/` (superseded by this).

## Stack
Static — plain HTML + CSS + vanilla JS. No build step, no node_modules. Deploy via Netlify drop or any static host.

## Brand (this build)
- Base: white `#fff` / soft `#f5f7f9`. Ink `#0a0c10`. Accent: brand cyan `#02EDFF` for marks/glows, `#008fa3` (cy-ink) for readable text accents. Red `#e23a4d` ONLY for the 98% failure stat. Dark used inside contrast panels (ledger right column, CTA).
- Type: Clash Display (display, Fontshare CDN) / Satoshi (body, Fontshare) / JetBrains Mono (system labels). Deliberately different from the light site's Space Grotesk/Inter.
- Motifs: mono uppercase ⟨ SYS.0x ⟩ labels, hairline borders, outlined display words, dot-matrix orb (cyan/ink on white).
- NAV: floating pill (shrinks on scroll) + VERTICALS mega-menu → AI Real Estate / WhatsApp Automation / AI Voice Agents / Revenue Automation, each anchoring to a vertical card section (#v-realestate etc). Mobile: solid white overlay with verticals + company groups.

## Core hook (verbatim from Shreyas)
"98% of AI automation implementations do not show ROI" → "100% of our clients see a minimum 5× ROI when they onboard or consult with us."

## Sections
Hero (canvas dot-sphere orb, mouse-reactive) -> stack marquee -> 98%-vs-5x LEDGER -> video testimonials -> 4 VERTICAL card sections -> USE CASES (#agents) -> timeline process -> 3 case studies -> text testimonials -> PRICING (#pricing) -> closing founder panel -> LEARN (#learn) -> FAQ -> footer.

## New sections (added 10 Jul 2026, Bolna-inspired)
- **#agents Use Cases**: 9 voice-agent playbook cards (real estate x2, e-commerce x2, healthcare, home services, recruitment, hospitality, finance) with industry filter chips. Clicking a card opens a modal with the FULL playbook (overview, what it handles, sample call flow, integrations, KPIs, CTA). Modal content lives in static <template id="tpl-AGENT"> blocks in index.html; js/sections.js only clones/opens. Bottom-sheet on mobile.
- **#pricing Pricing**: 3 USD cards (Pilot from $500/mo incl 3,000+ min, Scale featured from $0.05/min, Enterprise custom) + dark Volume-Based Pricing calculator (slider 1K-100K min/mo, effective rate interpolates $0.08 to $0.045 log-scale, vs $0.30/min platform pricing). Logic in js/sections.js.
- **#learn Learn**: real YouTube videos from @AIwithShreyasRaj (scraped via Apify 10 Jul 2026), 21:9 featured + 9-video grid, reuses main.js .vid[data-video] click-to-play facade. CTAs: Subscribe + EducateX AI (never Skool).
- Nav pill/mobile/footer link Use Cases, Pricing, Learn. All new copy: USD only, zero em dashes.

## Interactions (js/main.js)
Canvas fibonacci-sphere orb w/ mouse parallax · IntersectionObserver reveals · animated counters · custom cursor (desktop only) · magnetic buttons · marquee · mobile nav overlay. All gated on `prefers-reduced-motion`.

## Key swap points
- Founder photo: `assets/shreyas-founder.jpg` (900px YouTube avatar — swap for a pro shoot photo when available).
- Case studies: UK Realty ₹80 Cr / Investors Propmart / Big Easy AC — SAME SIGN-OFF PENDING as the light site (named attribution + ₹80 Cr figure) before public deploy.
- Calendly: https://calendly.com/shreyasrajsony11/30min · Email: shreyas@rapid-xai.com
- Socials: youtube.com/@aiwithshreyasraj · instagram.com/ai.w.raj

## Deploy
Static. Drag folder to Netlify / `netlify deploy`. Serve `index.html`.
