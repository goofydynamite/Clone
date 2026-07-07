# Page Topology — primary-community-586131.framer.app ("Agenciy" template)

Source: https://primary-community-586131.framer.app/
Title: "Agenciy – Modern Template for Creative Agencies"
Meta description: "Agenciy – Framer template offers a modern, polished design with dedicated sections for services, portfolio, team, and blog. Built for creative agencies and professionals, it emphasizes clean layouts, dynamic visuals, and smooth interactions."

Total page height (desktop 1440–1536px viewport): ~12,877px
Global scroll container: `<html class="lenis">` — Lenis smooth-scroll is active site-wide (see BEHAVIORS.md).

## Section order (top to bottom)

| # | Name | DOM top→bottom (px) | Interaction model | Notes |
|---|------|----------------------|--------------------|-------|
| 1 | Nav | 0–94 | static (NOT sticky) | Pill-shaped nav, `position: relative`, scrolls away with page. Logo left, links center, "Let's Chat!" button right. |
| 2 | Hero | 94–876 | scroll-reveal | Headline "Create, Impactful" (Playfair italic on "Impactful"), tagline top-right, "Contact Us" + social icons, large 3D chrome sphere graphic, "We do" service tag list bottom-left, "Featured (02)" project thumbnail bottom-right. |
| 3 | Services ("What We Do") | 876–1824 | scroll-reveal | Badge "Our Services", heading "What We Do", intro paragraph, 4-card grid: Brand Identity / UI-UX Design / Web Development / Digital Marketing, each with icon + number (/01–/04) + description. |
| 4 | About + Stats | ~1824–2568 | scroll-reveal | Paragraph "We help ambitious brands and startups build digital products that stand out and scale...", 3-stat row: Projects Launched 140+, Years Of Experience 10+, Happy Clients 50+. Not wrapped in a `<section>` tag. |
| 5 | Projects showcase | 2568–5476 (very tall: 2908px) | **horizontal scroll-driven carousel** | Vertical scroll drives horizontal movement of project cards (classic Framer "pinned horizontal scroll" pattern). Cards seen: "The News" (Landing page design for news platform), "Virtual Reality Encounter" (Futuristic scene with a sleek VR headset), "Theo Agency Re-branding" (New brand identity theo UK Theo Agency). Each card has tag pills (e.g. Brand Identity, Web Development, SEO) and a floating badge panel (Honor Mentions / UI-UX Featured / Behance logos + dates). Ends with centered "View All Projects →" button. |
| 6 | Our Process | 5476–6376 | scroll-reveal | Badge "Our Process", 4-card row with icons (idea/design/code/launch — lightbulb, wand, code, rocket), each with a short description. |
| 7 | Award banner | 6376–7028 | scroll-reveal + marquee(?) | Badge "Our Award", large text "SOTY 2025 - 1st Winner", flanking small labels "Awwwards" / "A.I Car Landing" (marquee-style credential strip). |
| 8 | Team | ~7028–7836 | scroll-reveal | Badge "Team Members", heading "Meet Our Team Members", card row with photo + role tag (Leadership / Marketing Team / Development Team / ...). |
| 9 | Pricing | ~7956–9226 | scroll-reveal | Badge "Pricing Plan", heading "Plans That Scale With You", subtext, pricing cards below (not fully captured — verify card count/tiers during component extraction). |
| 10 | Testimonials | ~9226–10189 | scroll-reveal, staggered/floating layout | Quote cards positioned at different vertical offsets (not a simple grid) — e.g. Sarah Coleman (CEO at NovaTech), Daniel Reyes (Product Manager at Clarity CRM), each with avatar. Decorative wave/dot pattern background. |
| 11 | FAQ | 10189–11181 | **click-driven accordion** | Question rows with +/– toggle icon. First item ("How long does a typical project take?") is expanded by default; others collapsed. |
| 12 | Contact | ~11181–11871 (shared block with footer) | static form | Heading "Let's Talk / Your Next Big Idea", form fields: email input ("Enter the e-mail"), textarea ("More About The Project"), "Send Message" button. |
| 13 | Footer | tail of 11181–11871+ | static | Columns: Location (address text), Links (About/Project/Blogs), Socials (Instagram/X(Twitter)/Behance/Dribbble), Contact (phone number). Giant outlined/gradient "agenciy" wordmark as a background-style graphic. Bottom bar: "© 2025 Agenciy. All Right Reserved" + "Back to top" link. |

## Layout notes

- Single scrolling column, max content width appears constrained (~1300–1400px) with generous side padding (72px seen on Services section).
- Dark theme throughout: black background, off-white/gray text, translucent white overlays for card surfaces (`rgba(255,255,255,0.07)` etc.).
- No dark/light mode toggle observed.
- No sticky/fixed header — this is a deliberate design choice, do not build a floating nav.
- Decorative dot-grid / noise textures appear as background layers in several sections (Services, Testimonials, Award banner) — likely SVG or CSS radial-gradient patterns, verify per-section during extraction.
