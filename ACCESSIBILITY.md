# Accessibility Conformance & Verification

## Implemented Controls (`src/client/`)
- **Full Localization + RTL:** `EN` (English), `HI` (Devanagari Hindi), `ES` (Spanish), and `AR` (Arabic with `document.documentElement.dir = "rtl"`), with 100% key parity enforced by `tests/unit/i18n-parity.test.ts`.
- **Theme & High Contrast Tokens (`src/client/styles/app.css`):**
  - Light theme: `#0f172a` text on `#ffffff` surface (`>= 17:1`), `#334155` muted text (`>= 10:1`), `#ffffff` on `#1e40af` primary action (`>= 8.5:1`), `#64748b` borders (`>= 4.5:1`).
  - Dark theme: `#f8fafc` text on `#111827` surface (`>= 16:1`), `#cbd5e1` muted text (`>= 11:1`), `#0f172a` on `#60a5fa` primary action (`>= 7:1`), `#64748b` borders (`>= 3.8:1`).
  - Dedicated `[data-contrast="high"]` mode (`21:1` pure `#000000` / `#ffffff`).
- **Reduced Motion:** Honors `prefers-reduced-motion: reduce` and explicit `[data-reduced-motion="true"]` toggle, disabling CSS transitions and animations.
- **Screen-Reader Data Twins & Plain-Text Mode:** Both the 24h `PM2.5`/PBL SVG chart (with visible color/dash legend) and 5-sector dispersion radar SVG carry `role="img"` + `aria-labelledby` paired with `.sr-only` semantic `<table>` (with `<th scope="col">` headers) and `<ul>` twins, plus live numeric readouts next to CSTR sliders (`src/client/labs.ts`) and a dedicated `[data-plain-text="true"]` linear briefing mode.
- **Zero-Cost Voice (`Read Aloud`):** Uses native browser `window.speechSynthesis` across `en-US`, `hi-IN`, `es-ES`, `ar-SA` with clear fallback status when unavailable.
- **Keyboard Focus Management:** Includes a `<a href="#results">` skip link targeting `#results`, labeled lifestyle/corridor selectors (`src/client/views-lifestyle.ts`), and `installFocusTrap` in `src/client/dom.ts` trapping `Tab` / `Shift+Tab` inside modals/drawers, detaching `keydown` cleanly on `Escape` or Close, and restoring focus on close.
- **SC 1.4.10 Reflow (`320px`):** `overflow-x: clip`, `min-w-0` grid items, and responsive `viewBox` SVGs prevent horizontal scrolling at 320px width.

## Verified Audits
- `axe-core` across Light, Dark, High-Contrast, Plain-Text states (plus button-name negative control): **0 violations** (`tests/dom/a11y-wcag.test.ts`).
- Local Lighthouse Accessibility score: **100 / 100** (including `<th scope="col">` verification eliminating `td-has-header`).
