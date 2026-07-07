# ProcessSection Specification

## Overview
- **Target file:** `src/components/ProcessSection.tsx`
- **Section id:** `process`
- **Interaction model:** scroll-reveal (reuse `Reveal` component, same stagger pattern as `ServicesSection.tsx`)

## Design system already established (reuse, don't reinvent)
- `text-brand` / `bg-brand` = `#7c4dff`
- Badge pill pattern (see `ServicesSection.tsx`): `inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.07] px-4 py-2 text-sm text-white`, icon inside colored `text-brand`
- Mixed-typeface heading pattern used sitewide: one accent word in `font-serif italic text-brand`, rest in regular `font-medium` white — see `ServicesSection.tsx`'s "What We Do" heading for the exact pattern to copy
- Card grid pattern: `rounded-3xl border border-white/10` outer container with `divide-x`/`divide-y` between cells — see `ServicesSection.tsx`
- Small purple divider under card titles: `h-[2px] w-8 rounded-full bg-brand`
- Icon treatment: glass tile background `bg-white/[0.07] rounded-2xl`, Lucide icon inside sized ~28-32px, colored `text-brand` (match how the tinted/colored icon treatment reads on the Services cards — icons should NOT be plain white/gray, they should carry the brand purple)

## Content (verbatim — re-confirmed against the live source site this pass)

- Badge: "Our Process"
- Heading: "The Journey to a" (line 1, regular) / "Successful Product" (line 2 — a repeated pattern of mixed styling is NOT confirmed here, source site rendered this as a plain two-line heading with no italic accent word this time; render both lines in the same white, regular/medium weight style, no italic segment for this particular heading)
- Subtitle: "We keep things lean and collaborative — so ideas go from concept to launch without the chaos."

### 4 steps (in this exact order)

1. **`/01` Discover** — "Create visual identities that align with your voice and make lasting impressions." — icon: Lucide `Lightbulb`
2. **`/02` Design** — "Shape powerful experiences with purpose-driven creativity and thoughtful execution." — icon: Lucide `Wand2`
3. **`/03` Develop** — "Build scalable solutions that bring your vision to life with precision and performance." — icon: Lucide `Code2`
4. **`/04` Launch & Grow** — "Introduce your brand with impact through strategic rollouts that captivate and convert." — icon: Lucide `Rocket`

(Note: step 1's description text is verbatim from the source site and happens to duplicate the "Brand Identity" service card's description — this is intentional fidelity to the source, not a mistake to fix.)

## DOM Structure
Same overall shape as `ServicesSection.tsx`:
1. Badge pill
2. Heading + subtitle (subtitle can sit directly below heading, left-aligned, no need for the two-column heading/intro split that Services used — a single-column stacked header is fine and matches the source better here)
3. One bordered container (`rounded-3xl border border-white/10`) split into 4 equal columns (`grid-cols-1 md:grid-cols-2 lg:grid-cols-4`, `divide-y`/`divide-x` matching breakpoints), each cell: icon tile → index label (`/01`-`/04`, `text-brand`, small) → title (24px, weight 500, `text-foreground`) → small purple divider → description (`text-muted-foreground`)

## Styling specifics
- Section padding: `px-6 py-16 md:px-12 md:py-24 lg:px-[72px] lg:py-[120px]` (matches every other section)
- Max width: `mx-auto max-w-[1440px]`
- Heading size: `text-4xl font-medium text-white md:text-5xl lg:text-[64px]` (matches Services heading scale)
- Subtitle: `text-lg text-muted-foreground md:text-xl max-w-2xl`

## Responsive Behavior
- **Desktop:** 4-column grid in one bordered container
- **Mobile:** stack to single column with horizontal dividers instead of vertical (`divide-y md:divide-x md:divide-y-0`, same pattern as `ServicesSection.tsx`)

## Scope guardrails
- Reuse patterns from `ServicesSection.tsx` as closely as possible for visual consistency — read that file first.
- Do not wire into `src/app/page.tsx` — that's handled separately.
- Verify with `npx tsc --noEmit` before finishing.
