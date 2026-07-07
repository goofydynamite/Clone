# AboutStats Specification

## Overview
- **Target file:** `src/components/AboutStats.tsx`
- **Section id:** `about`
- **Interaction model:** scroll-reveal (fade-up on enter viewport, consistent with every other section built so far — reuse the existing `Reveal` component from `src/components/Reveal.tsx`, or `AnimatedHeadline`-style stagger is NOT needed here, just `Reveal`)

## Design system already established (reuse, don't reinvent)
- Brand purple token: `text-brand` / `bg-brand` (`#7c4dff`), already wired into `globals.css` theme
- Background: `bg-background` (pure black)
- Body copy color: `text-muted-foreground` (`#999999`)
- Fonts: `font-sans` (Inter, default), `font-serif` (Playfair Display), `font-cormorant` (Cormorant Garamond) — this section doesn't need italic serif accents, plain Inter is correct here
- Divider motif used elsewhere on this site: a short `h-[2px] w-8 rounded-full bg-brand` line (see `ServicesSection.tsx` for the exact pattern already in the codebase — match it)

## DOM Structure
Plain section, NOT part of a bordered card grid (unlike Services). Two-part layout:
1. A centered or left-aligned intro paragraph (verbatim text below)
2. Below it, a 3-column stat row (stacks to 1 column on mobile)

## Content (verbatim)

### Paragraph
"We help ambitious brands and startups build digital products that stand out and scale. We believe in working smart, building fast, and designing with purpose."

### Stats (in order)
1. Label: "Projects Launched" — Value: "140+"
2. Label: "Years Of Experience" — Value: "10+"
3. Label: "Happy Clients" — Value: "50+"

Each stat: the label sits above the number, with a thin horizontal divider line directly under the label (full width of that stat's column, subtle `border-white/10`, NOT the purple brand divider — this is a plain hairline separator per the source site, distinct from the purple accent divider used elsewhere).

## Computed styles (approximate — re-verify against live site once Chrome MCP reconnects; not yet re-confirmed this pass)
- Paragraph: ~20-24px, `text-foreground/90` or similar light color, max-width constrained to a readable line length (~700-800px), reasonably large/prominent (this reads as a secondary statement, bigger than typical body copy)
- Stat label: ~14-16px, `text-muted-foreground`, uppercase NOT confirmed — render as normal case per verbatim text above
- Stat number: very large display size, e.g. `text-6xl md:text-7xl lg:text-8xl`, weight 500-600, `text-foreground` (off-white, NOT purple — the numbers were white/off-white on the source site, not brand-colored)

## Responsive Behavior
- **Desktop:** intro paragraph full width or constrained, 3 stats in a row with generous gaps
- **Mobile:** stats stack to a single column, full width each

## Notes for the builder
- This section sits between Services and Projects in the page topology, but is a small, simple section — do NOT over-build it. Single component, ~60-80 lines of JSX is plenty.
- Do not invent icons or imagery for this section — it's text + numbers only per the source site.
- Verify with `npx tsc --noEmit` before finishing.
