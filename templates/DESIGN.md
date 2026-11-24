---
# Google DESIGN.md format (alpha). Tokens here generate the code's token files; change only by decision (id beside the value).
colors:
  background: "#F7F3EC"   # never pure #FFFFFF
  surface: "#FFFDF8"
  text: "#1B1A17"         # never pure #000000
  accent: "#1A3A52"
  danger: "#B3261E"
typography:
  display: { fontFamily: "<Typeface>", fontSize: 40, fontWeight: 700, lineHeight: 1.1 }
  body:    { fontFamily: "<Typeface>", fontSize: 16, fontWeight: 400, lineHeight: 1.5 }
spacing:
  scale: [4, 8, 12, 16, 24, 32, 48]
rounded:
  scale: [4, 8, 16, 999]
shadows:
  card: "0 2px 8px rgba(0,0,0,0.08)"
motion:
  fast: 120
  base: 200
  easing: "cubic-bezier(0.2, 0, 0, 1)"
components:
  button-primary: { background: accent, text: background, rounded: 8 }
---
<!-- layer: knowledge · status: living (changes only by decision) · verified: YYYY-MM-DD · budget: 200 lines -->
# <Project> design

## Overview
`<Direction in two sentences. The one memorable thing. What it must never look like.>`

## Colors
<Why these. Contrast pairs that pass WCAG AA. No pure black or pure white surfaces (decision 00NN).>

## Typography
<The typefaces and why; licence; how loaded. Scale use.>

## Layout
<Grid; spacing use; viewports the design is judged at: e.g. 360×800 and 1440×900.>

## Elevation & Depth
## Shapes
## Components
<Names and the tokens each uses. Details: docs/design/components.md.>

## Do's and Don'ts
- Don't: `<rejected pattern>` (decision 00NN)
- Don't: gradient-blob hero images (HARNESS.md §9)
- Don't: rows of three icons with identical copy (HARNESS.md §9)
- Don't: emoji used as icons (HARNESS.md §9)
- Don't: copy shaped like a placeholder (HARNESS.md §9)

## Iconography, imagery, motion, accessibility
<Icon set and weight; imagery rules; motion explains, never decorates; 44-pt targets; visible focus; reduced motion respected; labels on every control.>
