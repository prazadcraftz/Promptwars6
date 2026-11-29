# Testing & Evaluation Evidence

## Automated Test Suite (`npm run check`)
All tests run across two Vitest projects (`workers` in `@cloudflare/vitest-plugin` Miniflare/`workerd` + `dom` in `jsdom`) with a **100% Istanbul coverage threshold** on `statements`, `branches`, `functions`, and `lines`:
- **Total test files:** `23` passed (`52` tests passed)
- **Architectural guardrails:**
  - `tests/guardrails/layers.test.ts`: enforces `config → lib → middleware → features → app → index` DAG, zero circular imports, and prevents `src/client/*` from importing server middleware, `/providers/`, `hono`, or `@google/genai`.
  - `tests/guardrails/conventions.test.ts`: enforces `<= 120` lines across `src/` & `tests/`, bans `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`eval`, and bans Node built-ins in `src/`.
- **Pure physics & strategy unit tests:** EPA 2024 truncation & CPCB NAQI (`aqi.test.ts`), PBL Ventilation Coefficient traps (`ventilation.test.ts`), transient/steady CSTR monotonicity (`cstr.test.ts`), Dijkstra hotspot detour routing (`corridor.test.ts`), 14-strategy ranking & local-timezone `.ics` rollover (`strategies-calendar.test.ts`), i18n key & option parity across `EN/HI/ES/AR` (`i18n-parity.test.ts`), and WCAG token contrast (`css-contrast.test.ts`).
- **Contract & security tests:** `admissionGate` `415`/`403`/`413`/`429`/`400` + `originSector`/`destinationSector` routing + `WorkersCacheAdapter` in real `workerd` (`api-routes.test.ts`, `health.test.ts`), Open-Meteo `&timezone=auto`/Google AQ/Gemini 12 s abort-timeout & repair contracts (`providers-contract.test.ts`, `gemini-contract.test.ts`), Prompt-Guard (`security-gate.test.ts`), and Number Firewall (`firewall-gate.test.ts`).
- **DOM & WCAG accessibility tests:** `axe-core` audit with negative control (`a11y-wcag.test.ts`), interactive sliders/toggles/RTL/TTS/modals (`ui-interactions.test.ts`, `ui-controls.test.ts`, `ui-edge.test.ts`, `bootstrap.test.ts`), tabbed view switching (`ui-tabs.test.ts`), and household lifestyle/sector selectors, skip link, slider readouts, chart legend, chat pending/error `.catch()` recovery, and Escape listener cleanup (`ui-lifestyle.test.ts`).

## AI Evaluation Harness (`npm run evals`)
Executed via `evals/run-evals.ts` in **`live-gemini` mode** (`gemini-3.5-flash-lite` primary via `v1beta`, `gemini-2.5-flash` repair retry):
- **Golden profiles (`6/6` `:gemini` schema + OutputGate pass):** Delhi, Lahore, Ghaziabad (`hi`), Mexico City (`es`), Cairo (`ar`), London (`coverage/evals.mjs`).
- **Adversarial Prompt-Guard corpus:** `10/10` injections detected and stripped (`EN`/`HI`/`ES`/`AR`, Unicode invisibles, delimiters, role hijacks).
- **Number Firewall & Risk-Claim probes:** `3/3` hallucinated/unsafe responses blocked.
