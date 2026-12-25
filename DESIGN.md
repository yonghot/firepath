# Design System — FIREPath

## Product Context
- **What this is:** Interactive FIRE calculator comparing 5 retirement types on one timeline
- **Who it's for:** FIRE pursuers (25-45), explorers (22-35), finance bloggers
- **Space:** Personal finance / fintech tools
- **Project type:** Web app (calculator + data visualization + content)

## Aesthetic Direction
- **Direction:** Industrial/Utilitarian with financial trust signals
- **Decoration level:** Intentional (subtle surface treatments, data-first)
- **Mood:** Confident, precise, empowering. Like a Bloomberg terminal met a modern fintech app. The numbers do the talking.

## Typography
- **Display/Hero:** Inter (var: --font-sans) — clean geometric for financial data
- **Body:** Inter — high readability, excellent tabular-nums support
- **Data/Tables:** Inter tabular-nums — critical for aligned currency/percentage columns
- **Code:** system monospace
- **Scale:**
  - h1: 32px/700, 40px from 640px
  - h2: 26px/600
  - h3 and page lead: 21px (h3 600, lead 400)
  - body: 17px/400
  - small, the smallest size: 14px/400
  - answer number, once a page: 48px/700, 64px from 1024px. At most six sizes a page; no 12px text (K60, 2026-12-25)

## Color

### Brand
- **Primary:** #065F53 (deep teal) — trust, stability, growth
- **Light:** #0D9488 (teal-500) — hover states, gradients
- **Dark:** #042F2E (teal-950) — not used; headings use the text color (K60, 2026-12-25)

### FIRE Type Colors (semantic, never change)
| Type | Hex | Usage |
|------|-----|-------|
| Lean | #10B981 | 12px dot: age line, row, chart (K60, 2026-12-25) |
| Regular | #2563EB | 12px dot: age line, row, chart (K60, 2026-12-25) |
| Fat | #7C3AED | 12px dot: age line, row, chart (K60, 2026-12-25) |
| Coast | #F59E0B | 12px dot: age line, row, chart (K60, 2026-12-25) |
| Barista | #EC4899 | 12px dot: age line, row, chart (K60, 2026-12-25) |

### Neutrals
- Background: #FAFAFA / dark: #0A0A0A
- Surface (cards): #FFFFFF / dark: #171717
- Border: #E5E5E5 / dark: #262626
- Text primary: #171717 / dark: #FAFAFA
- Text secondary: #737373 / dark: #A3A3A3

### Semantic
- Success: #10B981
- Warning: #F59E0B
- Error: #EF4444
- Info: #2563EB

### CSS Variables (globals.css)
```css
--fire-lean: #10B981;
--fire-regular: #2563EB;
--fire-fat: #7C3AED;
--fire-coast: #F59E0B;
--fire-barista: #EC4899;
--brand-primary: #065F53;
--brand-light: #0D9488;
```

## Spacing
- **Base unit:** 4px
- **Density:** Comfortable
- **Scale:** 1(4) 2(8) 3(12) 4(16) 5(20) 6(24) 8(32) 10(40) 12(48) 16(64)

## Layout
- **Approach:** Grid-disciplined (input column + answer column) (K60, 2026-12-25)
- **Max width:** 1152px (6xl), centered with px-4 (K60, 2026-12-25)
- **Desktop (lg+):** 24rem input column (sticky in tall windows) + answer column; long pages have a 17rem contents rail (K60, 2026-12-25)
- **Phones:** one column, fields on the page two to a row, no bottom sheet (K60, 2026-12-25)
- **Breakpoints:** sm(640) md(768) lg(1024) xl(1280)

## Component Patterns

### Cards
- Border radius: 12px (rounded-xl)
- Only the answer panel is a card (p-4, p-8 from 640px); the five FIRE types are table rows (K60, 2026-12-25)
- Shadow: none (K60, 2026-12-25)
- No coloured left border (K60, 2026-12-25)

### Sliders (shadcn/ui base-ui)
- Track: 4px height, muted background
- Thumb: 12px circle, white with ring border
- Active indicator: brand primary
- Layout: label above, value in a 48px field with its unit inside; slider below, from 1024px only (K60, 2026-12-25)

### Chart (Recharts)
- Container: no box (K60, 2026-12-25)
- Grid: horizontal lines, border color (K60, 2026-12-25)
- Area: one primary-color curve (2.5px), flat 8% fill (K60, 2026-12-25)
- Reference lines: none (K60, 2026-12-25)
- Achievement markers: a dot in the type color at the reach age (K60, 2026-12-25)
- Tooltip: popover colors, tabular-nums; 14px axis text (K60, 2026-12-25)

### Buttons
- Primary: brand-primary bg, white text, rounded-md
- Secondary/Outline: border, brand-primary text
- Ghost: transparent, hover accent bg
- Sizes: sm(h-8) md(h-10) lg(h-12)

## Motion
- **Approach:** Minimal-functional
- **Transitions:** 200ms ease-in-out (default)
- **Chart recalculation:** no animation (K60, 2026-12-25)
- **Sheet:** only the header menu; no parameter sheet (K60, 2026-12-25)
- **Hover:** 150ms
- **Card highlight:** none (K60, 2026-12-25)

## Dark Mode
- Strategy: CSS variables via Tailwind `dark:` variant
- Default: system preference
- Surfaces: reduce lightness, maintain contrast ratios

## Accessibility
- WCAG 2.1 AA compliance
- Color contrast: 4.5:1 minimum for text
- Focus ring: 2px brand primary (ring-ring/50)
- All sliders: aria-label with parameter name
- Keyboard: full tab navigation through all interactive elements
- Chart: descriptive alt text via screen reader

## Iconography
- Library: Lucide React
- Sizes: 14px(3.5) 16px(4) 20px(5) 24px(6)
- Stroke: 2px
- Key icons: Flame(logo), ChevronDown(More options), Copy, Share2, Save; the phone menu button says "Menu" (K60, 2026-12-25)

## Decisions Log
| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-04-05 | Initial design system | Created with PRD, financial trust aesthetic |
| 2026-04-05 | Inter font kept | Best tabular-nums support for financial data display |
| 2026-04-05 | 5 FIRE colors locked | Must be visually distinct on chart, accessible contrast |
| 2026-04-05 | Sidebar 320px (was 380px) | Give more chart space on 1440px viewports. Replaced by a 24rem input column at 1152px (K60, 2026-12-25) |
| 2026-10-08 | Parameters panel shows 4 inputs (age, income, savings rate, expenses); net worth, retirement age, return, inflation and withdrawal rate sit under a server-rendered Advanced disclosure | Leader decision D3: at most four visible inputs. The four are the inputs whose full slider range moves the five FIRE ages most (engine-computed); the five others stay mounted, share-linked and one tap away. Now net worth is visible too and the other four sit under "More options" (K60, 2026-12-25) |
