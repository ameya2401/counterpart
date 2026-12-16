# Design System

## 1. Existing Design Specification

An existing design specification file, [DESIGN-vercel.md](file:///e:/study/counterpart/DESIGN-vercel.md), is present in the repository root. **Its contents are preserved untouched** as required by project rules.

This document records how Counterpart applies the monochrome Vercel/Geist tokens defined in `DESIGN-vercel.md` while strictly respecting the functional product constraints in Section 5 of the project specification.

---

## 2. Visual Direction & Restraint

Counterpart is a functional voice-training tool, not a marketing landing page. Therefore:
- **Use** the crisp ink-on-near-white surface ladder, 1px hairline borders, Geist typography, and 6px square app controls from `DESIGN-vercel.md`.
- **Do NOT use** the marketing hero multi-stop mesh gradient, marketing pill CTAs, purple AI gradients, glowing buttons, stock photos, or decorative analytics cards.

---

## 3. Token Mapping (from `DESIGN-vercel.md`)

### Colors
- **Page Canvas (`canvas`):** `#fafafa`
- **Elevated Surface (`canvas-elevated`):** `#ffffff` (cards, transcript container, product reference card, report panels)
- **Inset / Soft Well (`hairline-soft`):** `#f2f2f2` (subtle alternating turn surface or metadata strip)
- **Primary Ink / Action Fill (`ink` / `primary`):** `#171717` with `#ffffff` (`on-primary`) text
- **Secondary Body Copy (`body`):** `#4d4d4d`
- **Muted Metadata (`mute`):** `#8f8f8f`
- **Faint Placeholders (`faint`):** `#a1a1a1`
- **Borders (`hairline`):** `1px solid #ebebeb`
- **Semantic Accents (used sparingly for state & errors only):**
  - Active / Listening / Focus signal: `#0070f3` (`link`) with `#d3e5ff` (`link-soft`) subtle indicator
  - Warning / Caution: `#f5a623` (`warning`) / `#ab570a` (`warning-deep`) on `#ffefcf` (`warning-soft`)
  - Error / Stop / Destructive: `#ee0000` (`error`) / `#c50000` (`error-deep`)

### Typography
- **Sans (`--font-geist-sans`):** `Geist, Arial, sans-serif` — UI, headings, transcript text, coaching report
- **Mono (`--font-geist-mono`):** `Geist Mono, ui-monospace, SFMono-Regular, Menlo, monospace` — uppercase section eyebrows (`12px`, weight `500`), policy figures, scores, timestamps
- **Weights:** `600` for headings (`letter-spacing: -0.04em` to `-0.02em`), `500` for buttons/labels, `400` for body copy. No italic styling or ultra-heavy weights.

### Radius & Elevation
- **Buttons & Inputs:** `6px` (`rounded.sm`) — crisp app controls (`Start Session`, `End Session`, `Send`, `Copy Report`, `Download`)
- **Cards & Containers:** `12px` (`rounded.md`) — flat `1px solid #ebebeb` border on `#ffffff` background, Level-0 flat by default (or subtle `0px 1px 1px rgba(0,0,0,0.04)` whisper shadow where helpful).
- **Status Dot:** `9999px` (`rounded.full`) small 8px status indicator only.

### Layout & Motion
- **Container:** Centered `max-w-5xl` (~1024px) desktop-first two-column or stacked workspace so the **Product Reference Card** remains easy to scan during a live call alongside the **Transcript**.
- **Motion:** Minimal subtle transitions (`150ms` opacity/border transitions) only when communicating interactive state changes (e.g., active listening indicator). No decorative animations.
