# Nav Specification

## Overview
- **Target file:** `src/components/Nav.tsx`
- **Screenshot reference:** desktop hero screenshot shows the nav at the very top (logo "agenciy" left, pill nav center, "Let's Chat!" button right) — see description below, exact pixel screenshot not saved to disk but described precisely here.
- **Interaction model:** static (NOT sticky/fixed — confirmed via computed styles: `position: relative` on `<nav>` and every ancestor up to page root). It scrolls away normally with the page.

## DOM Structure
`<header>` (full-width, padding `40px 72px 0px`, transparent bg) containing a flex row:
1. Logo — `<img src="/images/2yGgv71rVd2JrxiQF4KRcEulU.png" alt="logo">`, displayed size ~57x22px (natural 237x72, wordmark reads "agenciy" in script font with a small superscript ® mark)
2. Pill nav — `<nav>`: rounded pill container, flex row, 5 text links
3. CTA button — pill button "Let's Chat!" + right-arrow icon (use Lucide `ArrowUpRight` or `ArrowRight`)

## Computed Styles (exact values from getComputedStyle)

### `<nav>` pill container
- display: flex, flexDirection: row, alignItems: center
- gap: 56px (between logo group / links group / button — note: logo and button are siblings of nav at the header level, not inside nav itself; nav itself just wraps the 5 links)
- padding: 16px 32px
- borderRadius: 100px (full pill)
- border: none, but `box-shadow: rgba(134, 134, 134, 0.5) 0.5px 0.5px 0px 0px inset` (a subtle 0.5px inset hairline border — implement with `box-shadow: inset 0.5px 0.5px 0px rgba(134,134,134,0.5)` or a 1px semi-transparent border)
- background: transparent (rgba(0,0,0,0))
- height: 54px
- width: auto (fits content, ~520px at desktop with 5 links)

### Nav links
- font: Inter, 14px, weight 400
- color: `rgb(153, 153, 153)` (muted gray)
- text: "Services" → `#service` (in-page anchor), "About" → `/about`, "Projects" → `/projects`, "Blog" → `/blogs`, "Contact" → `/contact`
- No visible hover styles captured this pass — apply a reasonable `hover:text-foreground transition-colors` (brightens to white/near-white on hover), standard pattern for this kind of nav.

### Header container
- padding: `40px 72px 0px` (note: 0 bottom padding — hero content starts immediately after)
- background: transparent
- justify-content: space-between (logo left, nav pill centered, button right)

### "Let's Chat!" button
- Pill shape, off-white/cream background (`#eeeeee` — matches `--primary` token), black/dark text
- Bounding box observed: ~186px × 52px (text + icon + padding)
- Contains text "Let's Chat!" plus a circular arrow icon to the right (small dark circle with white arrow, OR just a plain arrow glyph — reference screenshot: it's a right-pointing arrow inside the pill, not a separate circle)
- Use `rounded-full bg-primary text-primary-foreground px-6 py-3 flex items-center gap-2 font-medium text-sm` as the base and adjust to match screenshot exactly once built.

## States & Behaviors
- Static — no scroll-linked behavior (confirmed, do not add a shrink/sticky effect).
- Hover on links: reasonable color brighten transition (150-200ms).
- Hover on "Let's Chat!" button: reasonable scale/opacity micro-interaction (standard button hover).

## Assets
- Logo: `public/images/2yGgv71rVd2JrxiQF4KRcEulU.png`

## Text Content (verbatim)
- Logo alt: "agenciy"
- Links: Services, About, Projects, Blog, Contact
- Button: "Let's Chat!"

## Responsive Behavior
- **Desktop (1440px):** full row layout as described.
- **Tablet/Mobile:** not yet verified via automation (see BEHAVIORS.md caveat) — apply standard mobile-first pattern: collapse nav links into a hamburger/menu toggle below ~768px, keep logo + button visible. Builder should use best judgment consistent with the rest of the site's mobile-first Tailwind conventions and flag this as a follow-up to visually verify.
- **Breakpoint:** assume ~768px for hamburger collapse (verify later).
