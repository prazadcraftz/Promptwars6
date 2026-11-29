# Architecture Decision Records (ADRs)

## ADR-01: Two-Phase Progressive Render (Deterministic Core Before LLM)
- **Decision:** Separate `POST /api/plan` (pure deterministic telemetry + physics) from `POST /api/assistant` (Gemini narrative).
- **Why:** Severe smog guidance must be instant (`~27 ms` warm, `< 400 ms` target) and never block on LLM latency or quota errors.

## ADR-02: Zero-Framework Vanilla TS UI Instead of React 19
- **Decision:** Use strict modular Vanilla TypeScript (`createElement` / `createElementNS`) + Tailwind v4.
- **Why:** Avoids ~55+ KB gzipped React runtime overhead, satisfies `require-trusted-types-for 'script'` CSP with zero `innerHTML`, and keeps total production assets under `25 KB` gzipped (`24.54 kB`).

## ADR-03: `@cloudflare/vitest-plugin` + Pinned TypeScript `<6.1`
- **Decision:** Use `@cloudflare/vitest-plugin@1.10.1` (the official successor to deprecated `@cloudflare/vitest-pool-workers`) with `vitest@5.1.2` and `typescript@5.9.3`.
- **Why:** Eliminates 6 transitive vulnerabilities from legacy `@cloudflare/vitest-pool-workers@0.23.0` (`npm audit` = 0 vulnerabilities) and preserves `typescript-eslint@8` peer compatibility.

## ADR-04: Split `tsconfig.worker.json` and `tsconfig.client.json`
- **Decision:** Separate Workers types (`worker-configuration.d.ts`) from DOM lib (`tsconfig.client.json`).
- **Why:** Prevents global `Element` / `CacheStorage` collisions while providing compile-time isolation between edge handlers and browser code.

## ADR-05: Unbound `fetch` Invocation Inside Worker Providers
- **Decision:** Invoke injected `fetchFn` via a local unbound reference (`const doFetch = this.fetchFn; await doFetch(...)`) rather than `this.fetchFn(...)`.
- **Why:** Verified against local `wrangler dev`: calling `globalThis.fetch` as a class method (`this.fetchFn(...)`) throws `TypeError: Illegal invocation` inside `workerd`.

## ADR-06: Grounded Output Gate + Dual Allowlist Number Firewall
- **Decision:** Validate every Gemini response through Zod + sentence completeness + risk-claim safety + Number Firewall (separating `PlanBrief` atmospheric truth from `profile.notes` user-supplied numbers), using `gemini-3.5-flash-lite` primary and `gemini-2.5-flash` repair retry (`v1beta`) before falling back to localized `rules`.
- **Why:** Prevents LLM arithmetic/AQI hallucinations and contradictory outdoor safety advice.
