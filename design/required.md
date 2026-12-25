# design/required.md — FIREPath Required Patterns

The positive counterpart to `forbidden.md`. New UI **must** satisfy these. Treat each as a review gate; pair with `principles.md`.

## Tokens & color
- **Use tokens, never literals.** Colors come from `FIRE_COLORS` / `--fire-*` (FIRE types), `--brand-primary` / `--brand-light` (brand), or the OKLCH neutral/semantic vars in `globals.css`. See `design/tokens.css` for the canonical set.
- **FIRE-type color = semantics.** Render any FIRE type via its locked token; name it beside its 12px dot, so it never relies on hue (K60, 2026-12-25).
- **Respect light + dark.** Every surface must work in both themes (`.dark` variant); maintain contrast on both.

## Typography
- **Inter for sans**, weight/size for hierarchy (14, 17, 21, 26, H1 32→40, answer 48→64) (K60, 2026-12-25). Don't introduce a second display typeface.
- **`tabular-nums` on every financial figure** — currency, percentages, ages, year counts. Misaligned numerals are a bug.
- **`font-mono` only for formulas** (K60, 2026-12-25).

## Layout & spacing
- **4px spacing scale only** (4/8/12/16/20/24/32/40/48/64). No off-grid values.
- **Grid discipline:** max-width 1152px centered (`px-4`); from 1024px a 24rem input column beside the answer; phones one column with the fields on the page (K60, 2026-12-25).
- **Radius from `--radius`:** answer panel `rounded-xl`, buttons `rounded-md`; the chart has no box (K60, 2026-12-25).
- **No decoration:** no shadows, gradients or coloured left bars; boxes only for a form field, the answer panel and a warning (K60, 2026-12-25).

## Motion
- **150–300ms, functional.** hover 150ms · default 200ms · no chart animation, no parameter sheet (K60, 2026-12-25).
- Motion only answers a press, never merely decorates (K60, 2026-12-25). Respect reduced-motion.

## Accessibility (WCAG 2.1 AA — required, not optional)
- **Keyboard:** every interactive element reachable and operable; focus behavior mirrors hover behavior.
- **Visible focus:** 2px teal ring (`ring-ring` with `focus-visible:ring-2`; K60, 2026-12-25); never remove it.
- **Labels:** a visible label on every field, which also names its slider (`aria-labelledby`); the age line's label names every age; chart interpretable without color (K60, 2026-12-25).
- **Contrast:** ≥ 4.5:1 for text in both themes.
- **Color independence:** state/identity must have a non-color cue too (dash pattern, label, icon).

## Content & trust
- **Honest edge states** ("After 80" when unreached) (K60, 2026-12-25); no fake precision, urgency, or dark patterns.
- **Consistent terminology** — "Lean/Regular/Fat/Coast/Barista FIRE", uppercase "FIRE", and the format helpers in `lib/utils/format` for money/percent.

## Architecture-adjacent (so UI stays clean)
- **No business logic in components** (CLAUDE.md): calculations live in `lib/engine`; data access via hooks/services/repositories. Components render and wire interactions only.
- **Performance budget:** LCP < 2.5s, FID < 100ms, CLS < 0.1; premium-only panels stay code-split (`next/dynamic`).
