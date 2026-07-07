# Hero Specification

## Overview
- **Target file:** `src/components/Hero.tsx`
- **Section id:** `hero`
- **Interaction model:** scroll-reveal on load (elements fade/slide in on mount — treat as a simple entrance animation, e.g. fade-up with stagger, since this is above-the-fold and visible immediately on page load).

## DOM Structure
Full-width section, black background, ~782px tall at desktop, containing (all absolutely/flex positioned within one relative container):
1. Top-left: two-line headline, "Create," (line 1) + "Impactful" (line 2, italic)
2. Top-right: tagline paragraph + horizontal divider + "Contact Us" label + row of 4 circular social icon buttons (Facebook, Instagram, Dribbble, Behance)
3. Bottom-left: "We do" label + 2x2 (or 2-column) list of service tags: "Brand Identity", "UI/UX Design", "Development", "Marketing" (separated by " / ")
4. Bottom-right: "Featured" label + "(02)" counter + a small floating project thumbnail card (image `roc1Lnucb8KlIGyyPztnzS37QY.png`, ~271x173, rounded corners, appears to be a preview of one of the portfolio projects with a "NEW TEMPLATES" style badge overlay — this specific badge overlay is actually part of the Framer editor chrome, NOT site content — exclude it)
5. Center/background: large 3D chrome/glass sphere graphic — `public/images/1unviV3defPmI81PQUtSqRTQYY.svg` (948×446 natural), positioned bottom-center, partially cropped by the section bottom edge, with a radial dot-grid pattern behind it

## Computed Styles (exact values from getComputedStyle)

### Headline
- "Create," — Inter, 140px, weight 400, color `#ffffff`, line-height 128px, letter-spacing -8.4px (very tight tracking — important for matching the tight display-type look)
- "Impactful" — Playfair Display, 140px, **italic**, weight 400, color `#ffffff`, same line-height/tracking treatment
- Both lines stack directly (line 2 starts right under line 1, minimal gap)

### Tagline (top right)
- Text: "© We Build Brands,websites and digital experience with intension, clarity and care"
- Smaller size (~18-20px), color light gray/white, right-aligned or left-aligned block, max-width constrained (~3 lines as shown), followed by a full-width thin horizontal divider line (border-top, subtle gray ~10% opacity)

### "Contact Us" row
- Label text "Contact Us", 16-18px, white
- 4 circular icon buttons to the right: each ~40px diameter, subtle bg (`rgba(255,255,255,0.07)` — the `--glass` token), 1px subtle border, icon centered (use Lucide `Facebook`, `Instagram`, `Dribbble` — for Behance use a text "Bē" glyph or closest Lucide equivalent / simple monogram since Lucide has no Behance icon)

### "We do" service list
- Label "We do" — small, muted gray, ~14px
- Below it: 2-column list — "Brand Identity" / "UI/UX Design" on one visual line, "Development" / "Marketing" below — actually verify exact grouping from screenshot: appears as "Brand Identity / UI/UX Design" then "Development / Marketing" as two rows, each pair separated by a "/" character, ~16px white/light-gray text

### Featured project card
- Label "Featured" + counter "(02)" (small dark pill/badge for the "02")
- Small rounded-corner image card below, ~180×115 visible size (scaled down from natural 271×173), `object-fit: cover`, `border-radius` ~12-16px

### Background sphere
- SVG image, large (~950px wide), centered horizontally, bottom-aligned, partially clipped by section overflow
- Behind it: a subtle dot-grid pattern (small white/gray dots in a grid, low opacity) extending across the section — implement as a repeating radial-gradient background or a CSS mask, whichever renders closest to the screenshot

## Assets
- Sphere graphic: `public/images/1unviV3defPmI81PQUtSqRTQYY.svg`
- Featured thumbnail: `public/images/roc1Lnucb8KlIGyyPztnzS37QY.png`
- Icons: Lucide `Facebook`, `Instagram`, `Dribbble`; Behance as text monogram "Bē"

## Text Content (verbatim)
- "Create,"
- "Impactful" (italic)
- "© We Build Brands,websites and digital experience with intension, clarity and care"
- "Contact Us"
- "We do"
- "Brand Identity", "UI/UX Design", "Development", "Marketing"
- "Featured", "(02)"

## Responsive Behavior
- **Desktop (1440px):** as described, two-column top row (headline left, tagline+social right), two-column bottom row (service list left, featured card right), sphere centered behind everything.
- **Mobile:** not yet verified via automation — apply mobile-first stacking: headline first (reduce font-size substantially, e.g. `text-6xl`/`text-7xl` instead of 140px literal), tagline block below, service list and featured card stack vertically, sphere graphic scales down/repositions. Flag as needing visual re-verification once responsive testing tooling works.
- **Breakpoint:** assume ~1024px for the two-column → stacked transition.
