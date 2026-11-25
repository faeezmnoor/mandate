---
name: design-process
description: "The shared design process for repositories that use Mandate: the gated phases from direction to review, the default taste bar as checks, the evidence rules, the mandatory accessibility minimums and the Before/After/Why verdict. Load it before 'design this screen' and before any visual work, mock-up, component or interface review. Not for choosing a project's tokens or brand, which live in its DESIGN.md."
---
# design-process

Implements: T3.3 (FOUNDATIONS.md).

## The gated process
Direction in words → tokens (DESIGN.md frontmatter; a missing token is a decision request) → rendered mockup at every declared viewport and state → owner gate → build → review by an agent that did not build or design it.

Owner gate: put the rendered mock-ups to the owner as an owner item whose decision page links `docs/records/design/<id>/`, and record the reply in the slice's notes.md under "Pre-flight and owner gates"; a rule the owner gives becomes a decision record and a line in DESIGN.md's Do's and don'ts.

## Default quality bar (each a check with pass or fail)
These checks are the taste bar: colour, typography, imagery and finish. The project's DESIGN.md may replace one of them only by a decision ruled by the owner and recorded in its Do's and don'ts. No pure black or pure white surfaces. Licensed typefaces, loaded, rather than the system default. Every image and icon serves a stated purpose on its screen. Motion shows a change of state.

## Machine-made habits (each a check with pass or fail)
None of the habits that mark a screen as made by a machine: gradient-blob hero images, rows of three icons with identical copy, emoji used as icons, copy shaped like a placeholder. DESIGN.md's Do's and don'ts list them as don'ts, citing HARNESS.md §9 in place of a decision id (the DESIGN.md template carries them); a departure from one needs a decision ruled by the owner, as for the bar above.

## Evidence rules
Only rendered screenshots at the declared viewports count; a test suite cannot see a screen. A screenshot counts only after a cleared-cache restart of the bundler; a preview build that bypasses the bundler does not count. Save to `docs/records/design/<id>/` named screen-state-viewport.

## Accessibility minimums
Mandatory on every screen: no decision in a project's DESIGN.md replaces them, and they are not part of the default bar. WCAG 2.2 AA contrast; 44-pt touch targets; visible focus; labels on every control; reduced-motion honoured; text resizes.

## Review form
Each finding: Before / After / Why. Exactly one line `VERDICT: APPROVE|BLOCK`. Owner design rulings become decision records and a line in DESIGN.md "Do's and Don'ts".

Project additions (motion rules, platform constraints) live in the project's references file named by docs/workflow.md.
