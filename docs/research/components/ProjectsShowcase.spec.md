# ProjectsShowcase Specification

## Overview
- **Target file:** `src/components/ProjectsShowcase.tsx`
- **Section id:** `projects`
- **Interaction model: scroll-driven horizontal carousel.** This is the most complex section on the site. Confirmed via live inspection: NOT implemented with CSS `position: sticky` on the source site (no sticky/fixed elements found in the section) — it's JS/transform-driven. Vertical scroll input drives horizontal movement of the 3 project cards while the section is "pinned" in the viewport.

## Design system already established (reuse)
- `text-brand` (`#7c4dff`), `bg-background`, `text-muted-foreground`, `Reveal` component conventions used elsewhere — but note this section's OWN entrance is scroll-position-driven, not the simple fade-up `Reveal` used on other sections. Do not force-fit `Reveal` here.

## Implementation approach (specified precisely — follow this, don't reinvent)
Build a "pinned horizontal scroll" section using plain React + a scroll listener (no new npm dependencies):

1. Outer wrapper: a tall container, e.g. `h-[300vh]` (gives enough vertical scroll distance to drive the horizontal animation — tune this value so the horizontal pan completes at a comfortable scroll speed, not too fast/twitchy).
2. Inside it, an inner viewport: `sticky top-0 h-screen overflow-hidden flex items-center` — this pins the visible area while the outer wrapper's extra height is scrolled through.
3. Inside the sticky viewport, a flex row containing the 3 project cards, moved via `transform: translateX(...)` calculated from scroll progress:
   - Use a `ref` on the outer tall wrapper.
   - On scroll (`window.addEventListener('scroll', ...)`, passive, cleaned up in `useEffect`), compute progress = how far the wrapper has scrolled through the viewport (0 at the top of the wrapper entering pin range, 1 when the wrapper's extra scroll height has been consumed).
   - Map progress (0-1) to `translateX` from `0` to `-(trackWidth - viewportWidth)` so the last card ends flush at the end of the scroll range.
   - This must be a client component (`"use client"` at the top).
4. Each card: large image background (`next/image`, `fill`, `object-cover`, rounded corners e.g. `rounded-3xl`), with an overlay of: eyebrow/description text, title, 2 tag pills, and a small badge panel showing 2 credential lines (see content below) — position these as an overlay on top of the image (bottom-left for title/tags per source, top-right or similar for the badge panel), matching the general layout visible in the design references already captured in `docs/design-references/` if present, otherwise use reasonable overlay placement: title block bottom-left, badge panel top-right of each card.
5. After the last card, when scroll progress reaches 1, show a centered "View All Projects" button (can simply render below/after the pinned wrapper in normal flow — this button does NOT need to be part of the scroll-jacked track, just place it in the document flow right after the tall wrapper closes).

## Content (verbatim — re-confirmed against the live source site this pass, including exact image-to-card mapping)

### Card 1
- Image: `/images/2atPLR2IqGGvLEIP5GYe8EnOOeo.png`
- Eyebrow: "Landing page design for news platform"
- Title: "The News"
- Tags: "Brand Identity", "Web Development"
- Badge panel: "Honor Mentions — May 2024" and "UI/UX Featured — July 2024" (two separate credential lines)

### Card 2
- Image: `/images/NH3j2ImSbnpK9zkiaepQLR9qlY.png`
- Eyebrow: "Futuristic scene with a sleek VR headset"
- Title: "Virtual Reality Encounter"
- Tags: "Brand Identity", "SEO"
- Badge panel: "Honor Mentions — March 2024" and "UI/UX Featured — August 2024"

### Card 3
- Image: `/images/i1M8Jv2eLyenDXYjYmMXoV0by4.png`
- Eyebrow: "New brand identity theo UK Theo Agency"
- Title: "Theo Agency Re-branding"
- Tags: "Web & App Design", "Responsive Frontends"
- Badge panel: "Honor Mentions — June 2024" and "UI/UX Featured — August 2024"

### CTA
- "View All Projects" button with a right-arrow icon (Lucide `ArrowRight`), pill shape, off-white/cream background matching the "Let's Chat!" style seen elsewhere is NOT correct here — on the source site this button is a light/off-white pill with dark text (a secondary/inverse button style, distinct from the purple primary buttons used in Hero). Use `bg-white text-black` (or `bg-foreground text-background`) pill, NOT the purple gradient button style.

## Styling specifics
- Each card: large, roughly `70-80vw` wide on desktop so 3 cards create a genuine horizontal-scroll feeling, `aspect-[16/10]` or similar, `gap-8` between cards in the track
- Tag pills: same pill style as elsewhere (`rounded-full bg-white/[0.07] border border-white/10 px-3 py-1 text-xs`)
- Badge panel: small glass card (reuse `.glass3d` utility class already defined in `globals.css` — check it) OR a simple `bg-black/60 backdrop-blur rounded-xl p-3` panel, showing the 2 credential lines stacked
- Title: large, `text-3xl md:text-4xl font-medium text-white`
- Eyebrow: smaller, `text-sm text-white/80`, sits above the title

## Responsive Behavior
- **Desktop:** full scroll-jacked horizontal pan as described
- **Mobile:** scroll-jacking is fragile/janky on touch devices — for viewports below `lg`, fall back to a simple native horizontal-scroll swipeable row (`flex overflow-x-auto snap-x snap-mandatory`, no JS scroll-jacking) instead of the pinned effect. This is a deliberate simplification for mobile UX, not a fidelity gap to worry about.

## Scope guardrails
- This is the most complex section on the site — budget real effort here, but do not gold-plate beyond what's specified (e.g. don't add extra hover effects, extra animations, or additional cards beyond the 3 specified).
- Do not wire this into `src/app/page.tsx` — that's handled separately.
- Verify with `npx tsc --noEmit` before finishing. Also verify `npm run build` succeeds (scroll-listener client components can sometimes trip up on SSR/hydration — make sure `window` access is properly guarded inside `useEffect`, never at module/render top-level).
