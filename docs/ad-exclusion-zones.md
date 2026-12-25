# Ad exclusion zones — FIREPath (gofirepath.com)

> 부속M K05. Lists the widget CSS selectors the AdSense account owner should
> register as **Auto ads exclusion areas** (Ads ▸ By site ▸ Edit ▸ "Ad exclusion
> areas") so Google's automatic placement engine never places a unit inside or
> immediately beside FIREPath's calculator input/results surfaces. This is an
> owner-console action (부속M §10 P05) — this document is the code-side audit
> and selector reference for it; no ad code or Auto ads state is modified here.

## Why this matters

부속M §7's #1 account-fatal policy trap is **accidental-click proximity**: an
ad rendered close enough to an input field or "Calculate"/submit-style control
that a user tapping the control clicks the ad instead. AdSense's own guidance
is to keep a comfortable buffer (documented industry practice: ~150px) between
interactive calculator controls and any ad unit. FIREPath's layout already
achieves this structurally (see "Code-side audit" below); the exclusion-zone
registration is the belt-and-suspenders step so Auto ads' own placement
heuristics can't override that structure.

## Registrable selectors

Register these as ad exclusion areas in AdSense (one entry per calculator
surface). They cover every element that contains slider/input controls or a
result-adjacent action control on an ad-bearing page:

| Selector | What it covers | Page(s) |
|---|---|---|
| `[data-calculator-form]` | The input column: all nine fields, "More options", the terms row (or the phone "View results" button) and the example or restore links under it. The left column from 1024px, the top of the page on a phone (K60, 2026-12-25) | `/` |
| `[data-field]` | One field with its label and slider, per-control cover (K60, 2026-12-25) | `/` |
| `[data-testid="calculator-presets"]` | One-click example links under the fields and the terms row | `/` |
| `#fire-results` | The answer panel: the number, the age line, the five rows with their links and, after agreement, Copy link, Share and Save | `/`, `/result`, `/embed` |
| `form[aria-label="Healthcare bridge cost estimator"]` | Healthcare bridge estimator form (inputs and submit button); the page carries the Auto ads loader | `/healthcare-bridge` |
| `[aria-label="Financial advisor phone contact"]` | Primary-intent CTA (call variant) — a clickable action control, not itself an ad, but adjacent to the display slot | `/`, `/result`, guide pages |
| `[aria-label="Financial advisor referral"]` | Primary-intent CTA (CPL variant) | `/`, `/result`, guide pages |
| `[aria-label="Featured robo-advisor"]` | Primary-intent CTA (affiliate variant) | `/`, `/result`, guide pages |
| `button:has(svg.lucide-share-2)` (Share button) | Share button under the answer, on devices with Web Share, after agreement (K60, 2026-12-25) | `/`, `/result` |
| `[data-next-step]` | "Next steps": one button and two text links (healthcare tool, FIRE types, guides) under the result and at the end of content pages; real content links, not ads | `/`, `/result`, `/healthcare-bridge`, `/fire-types`, `/fire-guide`, `/safe-withdrawal-rate-backtest`, `/guide`, `/embed` |
| `#terms-consent` | Inline terms agreement (checkbox + "Agree and view results" button), under the fields on `/` and `/embed`, above the answer on `/result`, until the visitor agrees (K60, 2026-12-25) | `/`, `/result`, `/embed` |

The owner registers these selectors in the AdSense console; nothing in the code does it.

The `AdSlot`/`AdProvider` unit itself is always rendered inside an
`<aside aria-label="Advertisement">` (or `"Advertisement placeholder"` when
unconfigured) — Auto ads should never place an *additional* unit inside that
container; the container selector `aside[aria-label^="Advertisement"]` can be
registered as a **negative** reference if the owner wants to confirm Auto ads
isn't stacking a second unit inside the reserved slot.

## Code-side audit (부속M K05 acceptance criterion)

Verified by reading the DOM source order of every page that mounts an ad
(`AdSlot` via `ResultMonetization`/`AdProvider`, or directly):

- **`/` (home)** (K60, 2026-12-25) — DOM order: heading and lead → the input
  column `[data-calculator-form]` (fields, "More options", terms row, examples)
  → the answer panel `#fire-results` → `[data-next-step]` → "Compare two
  scenarios" → premium panels when purchasable → the growth chart → the full
  disclaimer `#results-disclaimer` → `ResultMonetization` (the ad area) → the
  rest of the page. No ad sits inside the input column or between the inputs
  and the answer. From 1024px the input column is on the left (24rem) and the
  rest on the right; the ad area spans both, `lg:mt-40` (160px) below them. The
  last control above it in the answer column is the "Methodology & sources"
  link in the disclaimer, whose text follows the link: measured 2026-12-25 from
  the bottom of that link to the ad area, 368px at 390px wide and 376px at
  1024px and 1440px. In a window 1024px or wider and 864px (54rem) or taller
  the input column is sticky while "More options" is closed, so at the end of
  the two columns its last link (an example, or "No thanks") stops 160px above
  the ad area; that is what `lg:mt-40` is for.
- **`/result`** — Noindex, and in the `(utility)` route group: no ad loader and
  no display unit (`ResultMonetization` is mounted with `displayAd={false}`), so
  nothing is placed there and there is no proximity surface. No calculator
  inputs render on this page at all (it is a read-only shared-result view).
- **`/guide` and `/guide/[slug]`** — No calculator inputs or "Calculate"
  buttons render on these pages at all (guide pages are articles with a single
  "Open Calculator" `<Link>` that navigates to `/`). The ad
  (`<AdSlot slot={NEXT_PUBLIC_ADSENSE_SLOT_GUIDE} />`) renders after the full
  article body and the CTA block, at the end of the `<article>`.
- **`/fire-types` and `/healthcare-bridge`** — Neither page mounts an ad unit of
  its own (no `AdSlot`/`AdProvider`/`ResultMonetization` import), but both sit
  under the `(main)` layout, which carries the Auto ads loader, so Auto ads may
  still place units on them. `/healthcare-bridge` has an input form, hence the
  `form[aria-label="Healthcare bridge cost estimator"]` exclusion above.

This DOM-order/component-composition contract is enforced by
`src/components/common/__tests__/ad-slot.test.ts` and
`src/lib/__tests__/content-pages.test.ts` (which pin which pages carry which
components); see `docs/PROGRESS.md` for the wave note recording this audit.

## Non-goals / what this document does NOT do

- Does not modify `ads.txt`, the AdSense loader, or any Auto ads state —
  registering these selectors in the AdSense console is an owner action
  (부속M §10 P05), out of scope for Claude Code per 부속M §9 guardrails.
  This document exists so the owner has the exact selector list ready for
  that console step.
- Does not change ad placement/behavior in code. The reserved-height
  (`min-h-[100px] md:min-h-[280px]`) CWV guard and the pathname-keyed re-init
  in `ad-slot.tsx` are unchanged.
