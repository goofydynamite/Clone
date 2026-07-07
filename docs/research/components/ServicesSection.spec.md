# ServicesSection Specification

## Overview
- **Target file:** `src/components/ServicesSection.tsx`
- **Section id:** `service`
- **Interaction model:** scroll-reveal (cards fade/slide up into view as the section enters the viewport — standard stagger, e.g. 80-100ms delay per card).

## DOM Structure
Full-width section, black background, padding `120px 72px`, containing:
1. Badge pill: "Our Services" (small pill, icon + text, subtle bg matching the `--glass` token, same pill style as nav/other section badges seen throughout the site)
2. Two-column header row: heading left ("What We Do" — see below), intro paragraph right
3. Below: a single bordered container (rounded corners, ~1px subtle border) split into 4 equal columns by thin vertical divider lines, one per service

## Computed Styles (exact values from getComputedStyle)

### Heading
- "What " — Playfair Display, italic, 64px, weight 400, color `#ffffff`, letter-spacing -1.92px
- "We Do" — Inter, 64px, weight ~500-600, color `#ffffff` (regular sans, not italic — mixed-typeface heading pattern used throughout this site: one word in Playfair italic accent, rest in Inter)

### Intro paragraph (top right, next to heading)
- Text: "We craft digital experiences from idea to launch — blending strategy, design, and engineering to build products that performs."
- ~18-20px, color muted gray (`#999999`-ish), max-width constrained to roughly match the heading's visual weight, left-aligned

### Card grid (4 columns in one bordered box)
- Each column: icon (3D-style rendered icon, see Assets below) + index label ("/01"–"/04", small muted gray, ~14px) + title (24px, weight 500, color `#eeeeee`) + description (~16px, color muted gray `#999999`, max ~3 lines)
- Columns separated by thin vertical divider lines (subtle border, ~1px, low-opacity white)
- Card icons are rendered as small 3D/glass-style graphic tiles (not flat line icons) — use the downloaded images if they correspond, otherwise substitute closest Lucide icon at larger size with a soft rounded-square glass background (`bg-white/[0.07] rounded-2xl p-4`) as a reasonable approximation: `Boxes` (Brand Identity), `Image` (UI/UX Design), `Code2` (Web Development), `BarChart3` (Digital Marketing)

## Per-Card Content (verbatim)

1. **`/01` Brand Identity** — "Create visual identities that align with your voice and make lasting impressions."
2. **`/02` UI/UX Design** — "Focus on user-first interfaces that are both beautiful, intiative, and purposes." *(verbatim from source, including the source site's own grammar quirk — keep as-is for fidelity)*
3. **`/03` Web Development** — "Develop high-performance websites and apps built to grow with you."
4. **`/04` Digital Marketing** — "Craft data-driven campaigns that attract, engage, and convert — across channels."

## States & Behaviors
- Scroll-reveal entrance per card (fade-up, staggered).
- No hover states captured this pass — apply a subtle card hover (e.g. slight background lightening or icon scale) as a reasonable default, consistent with the rest of the site's understated interaction style.

## Assets
- No specific downloaded image matched to these icons with certainty — use Lucide icons as specified above (sanctioned per AGENTS.md: "Icons: Lucide React (default)").

## Text Content (verbatim)
- Badge: "Our Services"
- Heading: "What We Do"
- Intro: "We craft digital experiences from idea to launch — blending strategy, design, and engineering to build products that performs."
- 4 cards as listed above.

## Responsive Behavior
- **Desktop (1440px):** 4-column grid in one bordered container, header as 2-column row (heading | intro).
- **Mobile:** not yet verified via automation — stack heading above intro (single column), stack the 4 service columns vertically with horizontal divider lines instead of vertical ones. Flag as needing visual re-verification.
- **Breakpoint:** assume ~1024px for 4-col → stacked.
