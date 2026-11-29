# Demo Guide & Build-in-Public Writeup

## 2-Minute Demo Script
1. **Instant Deterministic First Load:** Open the app for *New Delhi* and show the instant AQI banner, US EPA 2024 vs. India CPCB NAQI toggle (`238` vs. `333` in live Open-Meteo telemetry), and active PBL thermal inversion trap badge ($V_c = h_{\text{PBL}} \times u_{10}$).
2. **24h Inversion Curve & 5-Sector Live Grid:** Point out the shaded inversion hours and midday dispersion window on the 24h SVG chart alongside the 5 km cardinal dispersion radar (both backed by accessible `.sr-only` twins).
3. **Interactive CSTR Lab & Dijkstra Clean Corridors:** Drag room volume, Corsi-Rosenthal CADR (`0 → 620 → 850 m³/h`), and sealing level to show live steady-state $\text{PM}_{2.5}$ and avoided $\mu\text{g/day}$ updates, then compare shortest-distance vs. Dijkstra lowest-exposure corridors across transport modes.
4. **Action Transparency & Multilingual Security:** Open *"How this was calculated"* to inspect cited EPA EFH, Dal Porto (2022), Akagi (2011), and DEFRA factors; test Prompt-Guard flagging with an adversarial note and switch to `AR (RTL)` + `High Contrast` + `Read Aloud`.

## Build-in-Public Writeup Summary
- **Problem:** During multi-week winter thermal inversions, generic AQI apps that say *"stay indoors"* fail families who must cook, commute, and manage mixed-vulnerability households on tight budgets.
- **Architecture:** We built a deterministic-first Edge Worker (Cloudflare Workers + Hono) enforcing strict architectural layers, `100%` Istanbul test coverage across `workerd` + `jsdom`, `0` ESLint warnings (`max-lines: 120`, `complexity: 8`, zero `any`/`as`/`!`), and a `24.54 kB` gzipped accessible Vanilla TS UI scoring `100/100/100/100` in local Lighthouse.
- **GenAI Safety Lesson:** Never ask an LLM to guess AQI, CSTR decay, or emissions. Compute physics deterministically, fence untrusted notes with UUID nonces, verify every generated number against `PlanBrief` via a multilingual Number Firewall, and fall back cleanly to localized rules when needed.
