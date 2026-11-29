# Security Architecture

## Defense-in-Depth Request Pipeline
1. **HTTP Security Headers (`src/middleware/security-headers.ts` & `public/_headers`):**
   - `Content-Security-Policy`: `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; require-trusted-types-for 'script'`
   - `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`
   - Client renders exclusively via DOM APIs (`createElement`, `createElementNS`, `textContent`) with zero `innerHTML`/`outerHTML`/`insertAdjacentHTML` (verified by `tests/guardrails/conventions.test.ts`).
2. **Cheapest-First Admission Gate (`src/middleware/admission-gate.ts`):**
   - `415 UNSUPPORTED_MEDIA_TYPE`: rejects non-`application/json` `POST` requests before reading body.
   - `403 FORBIDDEN_ORIGIN`: blocks `Sec-Fetch-Site: cross-site` and mismatched `Origin` headers.
   - `413 PAYLOAD_TOO_LARGE`: streams `Request.body` up to `4096` UTF-8 bytes (`src/lib/stream-json.ts`) without trusting `Content-Length`.
   - `429 RATE_LIMITED`: enforces 30 requests/minute sliding-window rate limit with `Retry-After` (`src/middleware/rate-limit.ts`).
   - `400 VALIDATION_ERROR`: strict Zod `.strict()` schema validation (`src/features/plan/schemas.ts`).
3. **Multilingual Prompt-Guard (`src/middleware/prompt-guard.ts`):**
   - NFKC normalization, invisible/bidi Unicode stripping, non-whitespace control-character scanning, 9+ multilingual injection regex rules (`EN`/`HI`/`ES`/`AR`), sentence-level stripping, and random UUID-nonce fencing (`<<<HOUSEHOLD_NOTES_<nonce> ...>>>`).
4. **4-Stage LLM Output Gate & Number Firewall (`src/features/plan/output-gate.ts`, `number-firewall.ts`):**
   - Strict Zod schema check $\rightarrow$ sentence punctuation & placeholder check $\rightarrow$ contradictory low-risk claim blocker during high pollution $\rightarrow$ multilingual Number Firewall normalizing Devanagari (`०-९`), Eastern Arabic (`٠-٩`), and number words (`EN/HI/ES/AR`), keeping `userSupplied` notes numbers isolated from atmospheric metrics.
5. **CI Supply-Chain Hardening (`.github/workflows/`):**
   - SHA-pinned GitHub Actions (`actions/checkout`, `actions/setup-node`, `github/codeql-action`), weekly Dependabot, secret regex scan, CodeQL `security-extended`, and `npm audit --audit-level=low` (**0 vulnerabilities**).
