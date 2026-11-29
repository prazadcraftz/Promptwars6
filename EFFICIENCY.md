# Efficiency, Bundle & Measured Performance

## Client Production Bundle (`vite build`)
Measured directly from `npm run build`:
- `dist/index.html`: `0.90 kB` raw / **`0.56 kB` gzipped**
- `dist/assets/index-*.css`: `21.00 kB` raw / **`5.42 kB` gzipped**
- `dist/assets/index-*.js`: `55.72 kB` raw / **`18.56 kB` gzipped**
- **Total client payload:** **`24.54 kB` gzipped** (target `< 70 KB` gzipped; zero charting or UI framework dependencies).

## Edge Caching & 2-Phase Progressive Architecture
- **Phase 1 (`POST /api/plan`):** Computes deterministic dual AQI, PBL ventilation, CSTR IAQ, Dijkstra clean corridors, and ranked strategies immediately without waiting for any LLM call.
- **Phase 2 (`POST /api/assistant`):** Overlays Gemini narrative asynchronously, cached for `600s` by SHA-256 of `(PlanBrief + sanitizedNotes)`.
- **Upstream Caching (`src/features/air-quality/providers/cached.ts`):**
  - `CachedGeocoder`: `24h` (`86400s`) TTL via Edge Cache API.
  - `CachedAirQualityProvider`: `10m` (`600s`) TTL across rounded `0.01°` coordinates; 5 cardinal offsets fetched in **1 batched Open-Meteo AQ call** alongside 1 parallel Open-Meteo Weather PBL call.

## Measured Local `wrangler dev` (`workerd`) Latencies
Measured against local `wrangler dev --port 8787` with live Open-Meteo upstream (`timezone: Asia/Kolkata`, `utcOffsetSeconds: 19800`) across both local `rules` fallback and live `@google/genai` (`gemini-3.5-flash-lite` via `v1beta`):
- `GET /`: **`103.53 ms`** (`200`, `901 B`)
- `GET /api/health`: **`20.51 ms` cold / `17.90 ms` warm**
- `POST /api/plan` (live 5-point Open-Meteo batch + PBL Weather): **`1032.47 ms` cold / `28.01 ms` warm** (Workers Cache API hit)
- `POST /api/assistant` (local `rules` fallback): **`39.83 ms` cold / `24.16 ms` warm**
- `POST /api/assistant` (live `gemini-3.5-flash-lite` + Output Gate): **`4607 ms` cold (`source: "gemini"`) / `21 ms` warm (`source: "cache"`)**
- `POST /api/chat` (local `rules` fallback): **`31.11 ms`**
- `POST /api/chat` (live `gemini-3.5-flash-lite` + Output Gate): **`780 ms` (`source: "gemini"`)**

## Measured Local Lighthouse Audit (`http://127.0.0.1:8787`)
Measured via headless Chromium (`npx lighthouse http://127.0.0.1:8787` against local `wrangler dev`):
- **Performance:** `100`
- **Accessibility:** `100`
- **Best Practices:** `100`
- **SEO:** `100`

*(Note: Live remote Cloudflare Workers deployment requires `wrangler login`, which is not configured in this local environment.)*
