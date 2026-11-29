# VayuLens — Urban Air Quality Assistant

[![Live Deployment](https://img.shields.io/badge/Live%20App-vayu--lens.promptwars6.workers.dev-1e40af?style=for-the-badge&logo=cloudflareworkers&logoColor=white)](https://vayu-lens.promptwars6.workers.dev/)
[![Challenge](https://img.shields.io/badge/Google%20PromptWars%206-Urban%20Air%20Quality-0f766e?style=for-the-badge&logo=google&logoColor=white)](#problem--solution)
[![Tests & Coverage](https://img.shields.io/badge/Vitest%20Coverage-100%25%20(52%2F52)-15803d?style=for-the-badge)](TESTING.md)
[![ESLint](https://img.shields.io/badge/ESLint-0%20Warnings-15803d?style=for-the-badge)](CODE_QUALITY.md)
[![Accessibility](https://img.shields.io/badge/axe--core-0%20Violations%20%7C%204%20Locales-4338ca?style=for-the-badge)](ACCESSIBILITY.md)
[![Bundle Size](https://img.shields.io/badge/Client%20Bundle-23.51%20kB%20gzipped-334155?style=for-the-badge)](EFFICIENCY.md)

**VayuLens** is a deterministic-first, GenAI-grounded urban air quality assistant built for **Google Virtual PromptWars Challenge 6**. Instead of telling families to *"stay indoors"* during multi-week winter thermal inversions, it pairs real-time boundary-layer meteorology, indoor mass-balance physics, and corridor routing on **Cloudflare Workers + Hono** with a prompt-guarded, number-firewalled **Gemini (`@google/genai/web`)** guidance layer inside a **23.51 kB gzipped** Vanilla TypeScript web app.

> **Try the Live App:** **[https://vayu-lens.promptwars6.workers.dev/](https://vayu-lens.promptwars6.workers.dev/)**
>
> Live deployment Lighthouse audit (`vayu-lens.promptwars6.workers.dev`): **98 Performance** · **100 Accessibility** · **100 Best Practices** · **100 SEO** *(and **100/100/100/100** verified locally via `wrangler dev`; see [EFFICIENCY.md](EFFICIENCY.md))*.

---

## Table of Contents

- [Problem & Solution](#problem--solution)
- [Core Capabilities](#core-capabilities)
- [System Architecture](#system-architecture)
- [GenAI Safety & Hallucination Guardrails](#genai-safety--hallucination-guardrails)
- [Scientific & Physics Models](#scientific--physics-models)
- [API Reference](#api-reference)
- [Quick Start](#quick-start)
- [Verification, Coverage & AI Evals](#verification-coverage--ai-evals)
- [2-Minute Demo Script](#2-minute-demo-script)
- [Repository Structure & Documentation](#repository-structure--documentation)

---

## Problem & Solution

During severe winter smog episodes, shallow atmospheric boundary layers and calm winds trap $\text{PM}_{2.5}$, $\text{PM}_{10}$, and $\text{NO}_2$ near ground level for weeks. Households cannot simply "stay indoors indefinitely" — families must cook, commute to work or school, care for infants and seniors, and manage tight budgets.

VayuLens solves this in two decoupled phases:

1. **Instant Deterministic Physics First (`POST /api/plan`):** Computes dual AQI, thermal-inversion windows, 5-sector dispersion, indoor CSTR air-quality decay, Dijkstra exposure-minimizing routes, and 14 tailored family/community strategies with zero LLM latency or arithmetic guesswork.
2. **Safety-Gated GenAI Explanation (`POST /api/assistant` & `POST /api/chat`):** Streams localized narrative guidance and follow-up Q&A grounded strictly in the computed `PlanBrief` telemetry, fenced against prompt injection, and audited by a multilingual Number Firewall before reaching the screen.

---

## Core Capabilities

| Capability | What VayuLens Delivers |
| :--- | :--- |
| **5-Sector Telemetry + Inversion Physics** | Queries Open-Meteo Air Quality (`center`, `N`, `S`, `E`, `W` ~5 km grid in one batched call) alongside Weather boundary-layer height ($h_{\text{PBL}}$) and 10 m wind ($u_{10}$) in local city time (`&timezone=auto`), with optional Google Air Quality API center enrichment and offline regional climatology fallback. |
| **Dual AQI Standard Switch** | Live toggle between **US EPA 2024** (`0.0–9.0 µg/m³` Good, official decimal/integer truncation) and **India CPCB NAQI** (6 categories) across $\text{PM}_{2.5}$, $\text{PM}_{10}$, $\text{NO}_2$, and $\text{O}_3$. |
| **Best Ventilation Window + Calendar** | Detects trapped inversion regimes ($V_c < 1500\ \text{m}^2/\text{s}$ and $h_{\text{PBL}} < 300\ \text{m}$), highlights the cleanest 2-hour daytime dispersion window vs. worst smog peak, and exports **RFC 5545 `.ics`** & **Google Calendar** links with local-to-UTC conversion and next-day rollover awareness. |
| **Interactive CSTR Indoor Air Lab** | Live continuous-stirred-tank-reactor (CSTR) simulator for room volume ($20–120\ \text{m}^3$), Corsi-Rosenthal / purifier CADR ($0 / 400 / 620 / 850\ \text{m}^3/\text{h}$), envelope sealing (`leaky`, `standard`, `weatherstripped`), age group, and cooking fuel (`biomass`, `lpg`, `induction`). |
| **Dijkstra Clean Commute Corridors** | Compares shortest-distance vs. lowest-exposure multi-sector paths across **6 transport modes** (`solo_car`, `carpool`, `bus`, `metro`, `walk_n95`, `cycle_n95`), showing inhaled $\text{PM}_{2.5}$ dose savings ($\mu\text{g}$) and $\text{CO}_2\text{e}$ reductions. |
| **14 Ranked Strategies + Provenance** | Scores **14 actions** (4 daily routines, 5 IAQ hacks, 5 family/community alternatives) by audience (`family` / `community`), budget (`zero_cost`, `low_cost`, `equipment`), vulnerability, fuel, commute, and sector corridor — with a **"How this was calculated"** modal separating peer-reviewed `published` factors from explicit `assumption`s. |
| **Multilingual, RTL & Accessible UI** | Full **English (`EN`)**, **Hindi (`HI`)**, **Spanish (`ES`)**, and **Arabic (`AR`, auto `dir="rtl"`)** parity; Light/Dark/`21:1` High-Contrast themes; Reduced Motion; Plain-Text briefing view; native `speechSynthesis` *Read Aloud*; `.sr-only` semantic tables/lists for every SVG chart; keyboard focus trapping; and a `#results` skip link. |

---

## System Architecture

VayuLens enforces a strict compile-and-test **directed acyclic layer graph** (`config → lib → middleware → features → app → index`, plus an isolated `client` tier with zero imports from `hono`, `@google/genai`, middleware, or server providers).

```mermaid
flowchart LR
  UI["Vanilla TS Client<br/>23.51 kB gzipped · Zero Frameworks<br/>Overview · Telemetry · Indoor · Commutes"]

  subgraph Edge["Cloudflare Worker + Hono (src/app.ts)"]
    Hdr["Static Edge CSP<br/>public/_headers + securityHeaders"]
    Gate["Admission Gate<br/>415 JSON -> 403 Origin -> 413 4KB Stream<br/>-> 429 30/min -> 400 Zod .strict()"]
    Guard["Multilingual Prompt-Guard<br/>NFKC + Invisibles + 9 Regex Rules<br/>+ UUID Nonce Fencing"]
  end

  subgraph Phase1["Phase 1: Deterministic Engine (POST /api/plan)"]
    Geo["Open-Meteo Geocoder<br/>24h Edge Cache"]
    Met["5-Point Open-Meteo AQ + Weather PBL<br/>+ Optional Google AQ + Climatology Fallback<br/>10m Edge Cache"]
    Phys["Physics & Decision Engine<br/>Dual AQI · PBL Vc · CSTR IAQ<br/>Dijkstra Corridors · 14 Strategies · .ics"]
  end

  subgraph Phase2["Phase 2: GenAI Layer (POST /api/assistant & /api/chat)"]
    Gem["@google/genai/web (v1beta)<br/>gemini-3.5-flash-lite (12s timeout)<br/>-> gemini-2.5-flash repair -> rules fallback"]
    Out["4-Stage Output Gate<br/>Zod Schema -> Sentence Check<br/>-> Risk-Claim Blocker -> Number Firewall"]
    Cache["600s Narrative Cache<br/>SHA-256(PlanBrief + SanitizedNotes)"]
  end

  UI -->|"/api/geocode, /api/plan, /api/assistant, /api/chat"| Hdr --> Gate
  Gate --> Geo
  Gate --> Met --> Phys
  Phys -->|PlanBrief| Guard --> Gem --> Out --> Cache --> UI
```

<details>
<summary><strong>Architectural Decision Highlights</strong></summary>

Full Architecture Decision Records live in [docs/DECISIONS.md](docs/DECISIONS.md):

- **Zero-Framework Client (`ADR-02`):** Pure modular DOM manipulation (`createElement` / `createElementNS`, zero `innerHTML` sinks) satisfies `require-trusted-types-for 'script'` CSP and eliminates React/charting runtime bloat.
- **`@cloudflare/vitest-plugin` + Dual `tsconfig` (`ADR-03`, `ADR-04`):** Splits `tsconfig.worker.json` (`workerd` bindings) from `tsconfig.client.json` (DOM APIs) and runs real Miniflare/`workerd` route tests alongside `jsdom` UI/a11y tests with `0` audit vulnerabilities.
- **Unbound `fetch` Invocation (`ADR-05`):** Worker providers bind injected `fetchFn` locally (`const doFetch = this.fetchFn;`) to avoid `TypeError: Illegal invocation` inside Cloudflare's `workerd` runtime.

</details>

---

## GenAI Safety & Hallucination Guardrails

VayuLens treats LLMs purely as **grounded communicators**, never as calculators or trusted policy engines ([SECURITY.md](SECURITY.md)):

1. **Cheapest-First Request Admission (`src/middleware/admission-gate.ts`):** Rejects non-JSON `POST` payloads (`415`), cross-site origins (`403`), bodies exceeding `4096` streamed UTF-8 bytes without trusting `Content-Length` (`413`), rate bursts over `30 req/min` per IP (`429` + `Retry-After`), and malformed payloads (`400`).
2. **Multilingual Prompt-Guard (`src/middleware/prompt-guard.ts`):** Applies Unicode `NFKC` normalization, strips invisible/bidi formatting characters (`\u200B–\u200F`, `\u202A–\u202E`, `\u2060–\u206F`, `\uFEFF`), flags non-whitespace control characters, runs 9 injection rules across **English, Hindi, Spanish, and Arabic**, strips adversarial sentences, and wraps user text in per-request UUID nonces (`<<<HOUSEHOLD_NOTES_<nonce> ...>>>`).
3. **4-Stage Output Gate + Number Firewall (`src/features/plan/output-gate.ts`, `number-firewall.ts`):**
   - **Stage 1:** Validates strict `AssistantNarrativeSchema` / `ChatReplySchema` JSON via Zod `.strict()`.
   - **Stage 2:** Requires terminal sentence punctuation (`[.!?।؟]`) and blocks ellipsis/placeholder leaks (`TODO`, `TBD`, `lorem ipsum`).
   - **Stage 3:** Blocks contradictory safety advice (e.g., *"air is safe"*, *"open all windows"*, *"no mask needed"*, plus Hindi/Spanish/Arabic equivalents) whenever EPA AQI $> 150$ or a thermal inversion trap is active.
   - **Stage 4:** Normalizes ASCII, Devanagari (`०-९`), Eastern Arabic (`٠-٩`), and localized number words (`EN/HI/ES/AR`), verifying every numeric token against the `PlanBrief` atmospheric allowlist (keeping user-note numbers isolated from atmospheric claims).
4. **Automatic Repair & Guaranteed Fallback (`src/features/plan/providers/gemini-client.ts`):** If `gemini-3.5-flash-lite` times out (`12 s` `AbortController`) or violates any gate check, `runWithRepair` appends the exact violation reasons and retries once on `gemini-2.5-flash`, gracefully falling back to deterministic localized templates (`source: "rules"`) if still invalid or unconfigured.
5. **Browser & CI Hardening (`public/_headers`, `.github/workflows/`):** Serves `Content-Security-Policy` with `require-trusted-types-for 'script'`, `object-src 'none'`, `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, SHA-pinned GitHub Actions, Dependabot, regex secret scans, and CodeQL `security-extended`.

---

## Scientific & Physics Models

| Model | Formulation / Implementation | Grounded References |
| :--- | :--- | :--- |
| **Atmospheric Ventilation** (`src/features/air-quality/ventilation.ts`) | Ventilation coefficient $V_c = h_{\text{PBL}} \times u_{10}$ ($\text{m}^2/\text{s}$). Classifies `trapped` when $V_c < 1500\ \text{m}^2/\text{s}$ and $h_{\text{PBL}} < 300\ \text{m}$, then slides a 2-hour window to find the best dispersion and worst smog hours. | Boundary-layer dispersion meteorology |
| **Indoor CSTR Mass Balance** (`src/features/impact/cstr.ts`) | $k_{\text{total}} = k_{\text{ach}} + k_{\text{dep}} + \frac{\text{CADR}}{V}$, steady-state $C_{\text{ss}} = \frac{p \cdot k_{\text{ach}} \cdot C_{\text{out}} + S / V}{k_{\text{total}}}$, transient 8-hour integration against a `leaky` unpurified baseline (`CADR = 0`), scaled by age inhalation rate ($5.0–15.2\ \text{m}^3/\text{day}$). | US EPA Exposure Factors Handbook (EFH); Dal Porto et al. (2022), *Aerosol Sci. Technol.*; ASHRAE residential envelope ranges |
| **Dijkstra Clean Corridors** (`src/features/impact/dijkstra.ts`) | 5-node cardinal sector graph (`center`, `N`, `S`, `E`, `W`; $5.0\ \text{km}$ spokes, $7.1\ \text{km}$ ring edges) weighted by inhaled dose $\text{Dose}_e = \bar{C}_{\text{PM}_{2.5},e} \cdot p_{\text{cabin}} \cdot \frac{d_e}{v_{\text{mode}}} \cdot Q_{\text{inhale}}$ across 6 commute modes. | UK DESNZ / DEFRA 2024 GHG Conversion Factors; US EPA EFH inhalation rates |
| **Combustion & Community Impact** (`src/features/impact/factors.ts`) | Quantifies open biomass/leaf burning ($\text{PM}_{2.5}\ 10.0\ \text{g/kg}$, $\text{CO}_2\ 1580\ \text{g/kg}$) and cooking indoor emissions (`biomass 3500`, `lpg 600`, `induction 120 µg/h`) separately from tailpipe $\text{CO}_2\text{e}$. | Akagi et al. (2011), *Atmos. Chem. Phys.* |

---

## API Reference

| Endpoint | Method | Purpose | Edge Cache / Protection |
| :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | Service status, runtime `app`/`env`, supported locales (`en`, `hi`, `es`, `ar`) | `securityHeaders` |
| `/api/geocode?q=` | `GET` | Top-5 global city disambiguation with country, region, lat/lon, and IANA timezone | `24 h` Edge Cache (`CachedGeocoder`) + rate limit |
| `/api/plan` | `POST` | Full deterministic `DeterministicPlan` + `PlanBrief` (telemetry, CSTR, corridors, strategies, `.ics`) | `admissionGate` + `10 m` Edge Cache per `0.01°` coord (`CachedAirQualityProvider`) |
| `/api/assistant` | `POST` | Grounded narrative briefing (`summary`, `routineBrief`, `iaqBrief`, `alternativeBrief`, `impactExplanation`, `disclaimer`) | `admissionGate` + `Prompt-Guard` + `Output Gate` + `600 s` SHA-256 narrative cache |
| `/api/chat` | `POST` | Multi-turn (last 4 turns) grounded Q&A returning `{ answer, citedMetricLabel, followUpPrompt }` | `admissionGate` + `Prompt-Guard` + `Output Gate` + Number Firewall |

---

## Quick Start

### Prerequisites

- **Node.js 24+** and **npm**
- Optional: **Cloudflare account** (for `wrangler deploy`), **Google Gemini API key** (`GEMINI_API_KEY`), and **Google Maps Air Quality API key** (`GOOGLE_AQ_API_KEY`)

### 1. Install & Verify Locally

```bash
git clone https://github.com/prazadcraftz/Promptwars6.git
cd Promptwars6
npm ci
npm run check   # typecheck (worker+client) + eslint (--max-warnings 0) + vitest (100% coverage) + vite build
npm run evals   # golden profiles + adversarial Prompt-Guard + hallucination probes
```

### 2. Run Locally with Wrangler

Create a `.dev.vars` file (ignored by `.gitignore`) if you want live Gemini responses instead of the built-in deterministic `rules` fallback:

```ini
GEMINI_API_KEY=your_gemini_api_key
# GOOGLE_AQ_API_KEY=your_optional_google_air_quality_key
```

Start the Cloudflare Worker + built frontend:

```bash
npm run build
npm run dev     # serves Worker APIs + dist/ assets via wrangler dev
```

*(For rapid client-only styling iteration, use `npm run dev:ui` to start Vite.)*

### 3. Deploy to Cloudflare Workers

```bash
npx wrangler login
npx wrangler secret put GEMINI_API_KEY
# Optional: npx wrangler secret put GOOGLE_AQ_API_KEY
npm run deploy  # runs vite build && wrangler deploy
```

| Environment Variable / Secret | Required? | Purpose |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Optional (Recommended) | Enables live `@google/genai` narratives and `/api/chat` (`gemini-3.5-flash-lite` + `gemini-2.5-flash` repair). Gracefully serves localized `rules` when unset. |
| `GOOGLE_AQ_API_KEY` | Optional | Adds `GoogleMapsAqProvider` center-station concentrations on top of keyless Open-Meteo 5-point data. |
| `APP_NAME` / `APP_ENV` | Configured in `wrangler.jsonc` | Exposed in `GET /api/health`. |

---

## Verification, Coverage & AI Evals

All checks below were verified directly against the current codebase:

- **`npm run typecheck`:** `0` errors across `tsconfig.worker.json` and `tsconfig.client.json` (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`).
- **`npm run lint`:** `0` errors, `0` warnings under `typescript-eslint` `strictTypeChecked` (`max-lines: 120`, `max-lines-per-function: 35`, `complexity: 8`, banning `any`, `as`, and `!`).
- **`npm run test:coverage`:** **23/23 test files passed, 52/52 tests passed** across `@cloudflare/vitest-plugin` (`workerd`) + `jsdom` with **100% Statements, 100% Branches, 100% Functions, and 100% Lines** Istanbul coverage.
- **Architectural & Security Guardrails:** Verifies layer DAG & zero circular imports (`layers.test.ts`), file-size & no-`innerHTML`/Node-builtin caps (`conventions.test.ts`), `axe-core` WCAG checks (`a11y-wcag.test.ts`), CSS contrast ratios (`css-contrast.test.ts`), and `npm audit` (**0 vulnerabilities**).
- **`npm run evals`:**
  - Golden multilingual/city profiles: **6/6 pass** (Delhi, Lahore, Ghaziabad `hi`, Mexico City `es`, Cairo `ar`, London — `p50: 0.95 ms` / `p95: 29.81 ms` in `offline-rules`; also verified `6/6` in `live-gemini` mode in [TESTING.md](TESTING.md)).
  - Adversarial Prompt-Guard corpus (`EN/HI/ES/AR`, Unicode invisibles, delimiters, role hijacks): **10/10 caught**.
  - Hallucination & unsafe-advice Number Firewall probes: **3/3 blocked**.

---

## 2-Minute Demo Script

1. **Instant First Load & Dual Standards:** Open [https://vayu-lens.promptwars6.workers.dev/](https://vayu-lens.promptwars6.workers.dev/) on *New Delhi*, toggle **US EPA 2024** vs. **India CPCB NAQI**, and inspect the live thermal-inversion badge ($V_c = h_{\text{PBL}} \times u_{10}$) plus one-click `.ics` / Google Calendar ventilation reminder.
2. **Tailor Lifestyle & Telemetry:** Expand **Customize profile** to switch `Age group`, `Budget tier`, `Cooking fuel` (e.g., `Biomass`), `Commute mode`, and `Origin -> Destination` sectors, then open the **Telemetry** tab for the 24h $\text{PM}_{2.5}$/PBL curve and 5-sector dispersion radar.
3. **Simulate IAQ & Clean Corridors:** Switch to the **Indoor** tab to drag room volume, Corsi-Rosenthal CADR (`0 → 620 → 850 m³/h`), and sealing sliders, then open **Commutes** to compare shortest-road vs. Dijkstra low-exposure routes across modes.
4. **Transparency, Prompt-Guard & Accessibility:** Click **"How this was calculated"** on any action card to inspect cited peer-reviewed factors, submit a prompt-injection test in household notes or **Ask VayuLens** chat, and switch language to **`AR` (RTL)** + **`High Contrast`** + **`Read Aloud`**.

---

## Repository Structure & Documentation

```text
.
├── src/
│   ├── config/                # Locale constants, body size limits, AppEnv types
│   ├── lib/                   # Streaming 4KB JSON reader, SHA-256/nonce, CachePort, type guards
│   ├── middleware/            # Security CSP headers, admission gate, rate limiter, Prompt-Guard
│   ├── features/
│   │   ├── air-quality/       # EPA/CPCB breakpoints, PBL ventilation, Open-Meteo/Google AQ/climatology
│   │   ├── impact/            # CSTR indoor solver, Dijkstra corridor router, cited EPA/DEFRA/Akagi factors
│   │   ├── plan/              # Strategy ranker (14 rules), .ics calendar, Output Gate, Number Firewall, Gemini client
│   │   └── health/            # /api/health status builder
│   ├── client/                # Zero-framework Vanilla TS UI, tabs, SVG charts, CSTR lab, EN/HI/ES/AR i18n, a11y
│   ├── app.ts                 # Hono API composition & dependency injection
│   └── index.ts               # Cloudflare Workers entrypoint + static ASSETS fallback
├── tests/                     # 23 suites (workerd API routes, DOM/axe-core a11y, units, DAG & line guardrails)
├── evals/                     # Golden profile benchmark + adversarial Prompt-Guard & hallucination harness
├── public/_headers            # Cloudflare static asset CSP (Trusted Types) & hardening headers
├── docs/                      # Architecture Decision Records & demo guide
└── wrangler.jsonc             # Cloudflare Workers + Assets configuration
```

### Deep-Dive Documentation

- [PROBLEM_ALIGNMENT.md](PROBLEM_ALIGNMENT.md) — Prompt requirement traceability matrix
- [SECURITY.md](SECURITY.md) — Admission gate, Prompt-Guard, Number Firewall & CI hardening
- [EFFICIENCY.md](EFFICIENCY.md) — Bundle breakdown, Edge Cache strategy & local `wrangler dev` benchmarks
- [TESTING.md](TESTING.md) — Dual `workerd` + `jsdom` suite & `live-gemini` eval results
- [ACCESSIBILITY.md](ACCESSIBILITY.md) — Multilingual RTL, contrast ratios, screen-reader twins & `axe-core` audit
- [CODE_QUALITY.md](CODE_QUALITY.md) — Strict TS/ESLint caps & automated architectural guardrails
- [docs/DECISIONS.md](docs/DECISIONS.md) — Architecture Decision Records (`ADR-01` – `ADR-06`)
- [docs/DEMO_AND_WRITEUP.md](docs/DEMO_AND_WRITEUP.md) — Walkthrough notes & build-in-public summary
