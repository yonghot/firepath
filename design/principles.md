# design/principles.md — FIREPath

Concrete, enforceable design principles derived from `DESIGN.md`, `globals.css`, `src/constants/fire-colors.ts`, and the calculator feature components. Use these as review gates for any UI change.

## 1. Data-first hierarchy
- The most important thing on any screen is a **number**. Size, weight, and position serve the data, not the chrome.
- Financial figures use `tabular-nums` **always** so columns and changing values stay aligned (e.g. the one answer number, `text-5xl lg:text-6xl font-bold tabular-nums`, and the result rows) (K60, 2026-12-25).
- Secondary metadata uses `text-sm text-muted-foreground` (14px, the smallest size); a FIRE type is its name in the text color beside a 12px dot, with no uppercase labels (K60, 2026-12-25).
- **Gate:** if a new component buries the key value beneath decorative or navigational chrome, redesign it.

## 2. FIRE-type colors are locked semantics
- `Lean #10B981 · Regular #2563EB · Fat #7C3AED · Coast #F59E0B · Barista #EC4899`. Defined once in `fire-colors.ts` (`FIRE_COLORS`) and mirrored in `globals.css` (`--fire-*`).
- These colors are 12px dots on the age line, the rows and the chart, never text (K60, 2026-12-25). Never hardcode a different value, never repurpose a FIRE hue for unrelated UI.
- Each FIRE type is named beside its dot (Coast shares amber with the Warning semantic) — never rely on hue alone (K60, 2026-12-25).
- **Gate:** any FIRE-type rendering must pull from `FIRE_COLORS`/`--fire-*`, not a literal.

## 3. Industrial-utilitarian restraint ("Bloomberg meets fintech")
- No shadows, gradients or coloured left bars; boxes only for a form field, the answer panel and a warning (K60, 2026-12-25).
- No glassmorphism, no ambient gradients, no decorative illustration, no oversized consumer-app rounding.
- **Gate:** for any new ornament, name the information it encodes. If none, remove it.

## 4. Grid discipline & comfortable density
- 4px base spacing scale: 4/8/12/16/20/24/32/40/48/64. Density is **comfortable** — not cramped, not airy.
- Layout: max-width **1152px** centered (`px-4`); from 1024px a **24rem input column** beside the answer; phones are one column with the fields on the page (K60, 2026-12-25).
- Radius from `--radius: 0.625rem`: answer panel `rounded-xl`, buttons `rounded-md`; the chart has no box (K60, 2026-12-25).
- **Gate:** spacing/padding values must map to the scale; don't introduce off-grid magic numbers.

## 5. Single typeface, weight-driven hierarchy
- **Inter** for everything sans (`--font-sans`, also aliased to `--font-heading`). This is deliberate for `tabular-nums` financial alignment — do not swap it for a "display" face.
- **Monospace** (`font-mono`) is reserved for formulas (K60, 2026-12-25). It is the system monospace stack; do not load a second web font for it.
- Hierarchy comes from the size/weight scale (14, 17, 21, 26, H1 32→40, answer 48→64) (K60, 2026-12-25), not from mixing typefaces.

## 6. Motion is functional feedback
- Stay within 150–300ms: hover 150ms, default 200ms; the chart does not animate and there is no parameter sheet (K60, 2026-12-25).
- There is no card highlight: motion only answers a press; it never decorates (K60, 2026-12-25).
- **Gate:** no entrance animations, parallax, or looping motion; respect reduced-motion.

## 7. Accessibility is non-negotiable (WCAG 2.1 AA)
- 4.5:1 text contrast minimum; 2px teal focus ring (`ring-ring`) never removed (K60, 2026-12-25).
- Every interactive element is keyboard-reachable and behaves identically on focus as on hover (the result is a table of links) (K60, 2026-12-25).
- Every field has a visible label, which also names its slider (`aria-labelledby`); the age line's label names every age; the chart stays interpretable without color (K60, 2026-12-25).
- **Gate:** new interactive components ship with aria labels, keyboard support, visible focus, and color-independent state cues.

## 8. Honest, trustworthy surfaces
- Show truthful edge states (e.g. "After 80" when a FIRE goal isn't reached by age 80) (K60, 2026-12-25) rather than blanks or fake precision.
- No dark patterns, urgency, or hidden costs; FIRE math is transparent and client-side. Trust is a design property, upheld by clarity and a11y as much as by copy.

## 9. One timeline, all five types
- The core value is comparing all five FIRE types on **one** surface: the age line, five rows sorted by age and one chart (K60, 2026-12-25). Don't fragment this into tabs or per-type screens; enhancements should deepen the single-surface comparison.
