# Code Quality & Architectural Guardrails

## Enforced Static Rules (`eslint.config.mjs` & `tsconfig.*.json`)
- **TypeScript Strictness:** `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`, `noImplicitOverride: true`, `noImplicitReturns: true`, `noUnusedLocals: true`, `noUnusedParameters: true`.
- **Zero Escape Hatches:** `@typescript-eslint/no-explicit-any: "error"`, `@typescript-eslint/consistent-type-assertions: ["error", { assertionStyle: "never" }]`, `@typescript-eslint/no-non-null-assertion: "error"`.
- **Complexity & File Size Caps:**
  - `max-lines: 120` (physical lines, enforced across `src/`, `tests/`, `evals/`)
  - `max-lines-per-function: 35`
  - `complexity: 8`
  - `--max-warnings 0`

## Architectural Layer DAG (`tests/guardrails/layers.test.ts`)
```text
config (0) → lib (1) → middleware (2) → features (3) → app (4) → index (5)
```
- `src/client/*` may import only `client`, `config`, `lib`, and pure `features` compute modules — never `middleware`, `app`, `index`, `hono`, `@google/genai`, or `/providers/`.
- Circular imports are rejected by automated DFS graph verification.
- Node built-ins (`node:*`, `fs`, `path`, `process.env`) and unsafe DOM sinks (`innerHTML`, `outerHTML`, `insertAdjacentHTML`, `eval`) are banned across `src/`.

## Verified Baseline
- `npm run typecheck`: **0 errors** (`tsconfig.worker.json` + `tsconfig.client.json`)
- `npm run lint`: **0 errors, 0 warnings**
- `npm run test:coverage`: **100% Statements / 100% Branches / 100% Functions / 100% Lines** (Istanbul)
- `npm audit --audit-level=low`: **0 vulnerabilities**
