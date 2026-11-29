# VayuLens — Urban Air Quality Assistant

GenAI-powered winter smog and urban air quality assistant built for **Google Virtual PromptWars Challenge 6**, combining deterministic atmospheric & indoor physics on Cloudflare Workers + Hono with a grounded `@google/genai` narrative & Q&A pipeline and a zero-framework Vanilla TypeScript UI.

## Key Capabilities
- **5-Point Spatial Grid + Thermal Inversion Physics:** Single batched Open-Meteo AQ call across center + N/S/E/W 5 km cardinal offsets paired with Open-Meteo boundary layer height ($h_{\text{PBL}}$) and 10 m wind ($u_{10}$ in `m/s`) to flag thermal inversions ($V_c = h_{\text{PBL}} \times u_{10} < 1500\ \text{m}^2/\text{s}$ and $h_{\text{PBL}} < 300\ \text{m}$).
- **Dual Index Engine:** Instant toggle between **US EPA 2024** (0–9.0 $\mu\text{g/m}^3$ Good, truncated to `0.1`) and **India CPCB NAQI** (6 categories).
- **Interactive CSTR Indoor Air Lab & Dijkstra Clean Corridors:** Steady-state + transient CSTR indoor mass-balance simulator and live-weighted Dijkstra exposure corridor routing across 6 transport modes with cited factors.
- **14 Family & Community Strategies + Calendar Reminders:** Low-emission daily routines, indoor air quality hacks, and collective alternatives with `.ics` + Google Calendar links (with automatic next-day rollover caveat).
- **Grounded Gemini Pipeline (`@google/genai/web`):** Primary `gemini-3.5-flash-lite` with `responseSchema` (`v1beta`) $\rightarrow$ `gemini-2.5-flash` repair retry $\rightarrow$ localized `EN/HI/ES/AR` rules fallback (`source: 'rules'`), gated by Prompt-Guard + 4-stage Output Gate + Number Firewall.

## Quick Start
```bash
npm ci
npm run check     # tsc + eslint --max-warnings 0 + vitest 100% Istanbul coverage + vite build
npm run evals     # Golden profiles + adversarial Prompt-Guard & Number Firewall harness
npm run dev       # Local Cloudflare Workers + Assets via Wrangler
```

Optional Worker secrets (`.dev.vars` locally or `wrangler secret put`):
- `GEMINI_API_KEY` — enables live `@google/genai` narrative & `/api/chat` (runs localized `rules` fallback when unset).
- `GOOGLE_AQ_API_KEY` — enables optional `GoogleMapsAqProvider` center enrichment on top of keyless Open-Meteo.

Deploy to Cloudflare Workers (requires `npx wrangler login`):
```bash
npm run deploy
```

## Documentation Index
- [PROBLEM_ALIGNMENT.md](PROBLEM_ALIGNMENT.md)
- [SECURITY.md](SECURITY.md)
- [EFFICIENCY.md](EFFICIENCY.md)
- [TESTING.md](TESTING.md)
- [ACCESSIBILITY.md](ACCESSIBILITY.md)
- [CODE_QUALITY.md](CODE_QUALITY.md)
- [docs/DECISIONS.md](docs/DECISIONS.md)
- [docs/DEMO_AND_WRITEUP.md](docs/DEMO_AND_WRITEUP.md)
