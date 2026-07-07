# Behaviors — primary-community-586131.framer.app ("Agenciy" template)

## Global

- **Smooth scroll library:** Lenis is active (`<html class="lenis">`). No exposed `window.lenis` instance (Framer bundles it internally). Clone must install and configure Lenis (or an equivalent smooth-scroll wrapper) at the app root so scroll feel matches — native scrollTo/scroll jumps feel noticeably different and were confirmed to desync visual reveal state during testing (programmatic `scrollTo` produced a blank/stuck viewport until a real wheel scroll occurred).
- **Nav is NOT sticky.** Verified via computed styles: `<nav class="framer-1cde53q">` and all ancestors up to the page root are `position: relative/static`. It scrolls away normally with the page. Do not implement a fixed/floating header.
- **Scroll-reveal animations:** present throughout — sections/cards are visibly in a "not yet revealed" (blank/low-opacity) state until scrolled near, then fade/slide into their final state. Observed consistently on: Services cards, About stats, Process cards, Team cards, Testimonial cards, FAQ rows. Exact per-element trigger/threshold and transition values must be captured during Phase 3 per-component extraction (this pass established that it's scroll-position/viewport-intersection driven, not click or hover).

## Section-specific

### Projects showcase (huge 2908px-tall section)
- **Interaction model: horizontal scroll-driven carousel**, NOT click-based tabs/arrows. Confirmed by scrolling straight down through the section — project cards ("The News" → "Virtual Reality Encounter" → "Theo Agency Re-branding") transition across the viewport purely from vertical scroll input, consistent with Framer's "pin + translateX by scroll progress" pattern.
- Card content changes in place as it moves — tag pills and heading text swap per card.
- A floating badge/credential panel (e.g. "Honor Mentions — May 2024", "UI/UX Featured — August 2024", Behance logo) sits fixed at one screen position while cards move past it, then updates its content per active card.
- Ends with a centered static "View All Projects →" button once the horizontal scroll completes.
- **Do not build this as click-driven tabs — that is the #1 costly mistake per the skill's guidance.**

### FAQ accordion
- **Interaction model: click-driven accordion.**
- First row ("How long does a typical project take?") renders expanded by default (minus icon), all others collapsed (plus icon).
- Exact expand/collapse transition (height/opacity, duration, easing) not yet measured — capture during Phase 3 component extraction by clicking each row and re-running getComputedStyle before/after.

### Award banner
- Contains a horizontal marquee-style strip of small credential text ("Awwwards", "A.I Car Landing", ...) flanking the large centered "SOTY 2025 - 1st Winner" text — likely a CSS/JS auto-scrolling marquee (infinite loop). Verify marquee mechanism (CSS `animation` vs. JS) during component extraction.

### Testimonials
- Cards are NOT in a simple grid — they're staggered at different vertical offsets (e.g. one card starts ~270px from section top, the next ~450px, offset horizontally too), giving a floating/scattered layout. Preserve this staggered positioning rather than collapsing to a uniform grid.

## Responsive

- Full 3-viewport sweep (1440/768/390) was attempted, but the automation tool's `resize_window` did not reliably re-render the page at the smaller viewport during this pass (screenshot continued to show desktop layout at 390px window width) — **this needs to be re-verified manually or via DevTools device toolbar before building responsive breakpoints.** Treat all responsive specifics in individual component specs as provisional/best-effort (mobile-first single-column stacking, consistent with the project's own Tailwind mobile-first convention) unless re-confirmed.

## Not yet swept (defer to per-component extraction in Phase 3)

- Hover states on: nav links, "Let's Chat!" button, service cards, project cards, team cards, pricing CTA buttons, footer social icons.
- Pricing card tier details (count of tiers, prices, feature lists) — pricing section was scrolled past quickly; needs a dedicated extraction pass.
- Exact scroll-reveal trigger thresholds and transition timing/easing per section.
