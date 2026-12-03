# Security Summary

- **Reviewed Scope:** Full codebase security audit across `server.ts`, `server/geminiService.ts`, `server/aiRoutes.ts`, `src/services/aiClient.ts`, `src/utils/inputSecurity.ts`, `src/utils/aiValidation.ts`, `src/utils/storage.ts`, `src/context/CareerOSContext.tsx`, and all React views (`src/components/*`).
- **Issues Resolved:** 1 backend hardening improvement applied in this audit (`app.set('trust proxy', 1)` in `server.ts` so the AI rate limiter identifies distinct clients behind a single reverse proxy instead of sharing one proxy IP bucket).
- **Dependency Scan (`bun audit`):** 0 known vulnerabilities reported across 247 audited packages in `bun.lock`.

## Safeguards Verified

| Area | Verification & Status | Implementation Location |
| --- | --- | --- |
| Gemini API Key Isolation | Key read strictly on the server from `process.env.GEMINI_API_KEY`; zero `VITE_*` secrets or hardcoded keys in client code; upstream error text scrubbed via `redactSecrets()` | `server/geminiService.ts`, `src/` |
| Prompt Boundary & Output Validation | Student inputs wrapped in `<student_*>` boundary tags with untrusted-data framing; server enforces JSON `responseSchema` plus strict runtime validators before returning data | `server/geminiService.ts`, `server/aiRoutes.ts`, `src/utils/aiValidation.ts` |
| Input & URL Sanitization | Control characters stripped, field lengths clamped, `http:`/`https:` scheme enforced on external links (`sanitizeSafeExternalUrl`), and avatar paths restricted against traversal or `javascript:`/`data:` schemes | `src/utils/inputSecurity.ts`, `src/components/OpportunitiesView.tsx` |
| Safe Rendering | Zero uses of `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write`, `eval`, or `new Function`; all AI and student strings render via standard React JSX text escaping | `src/` |
| Storage Integrity & Recovery | Browser `localStorage` data is parsed defensively and sanitized field-by-field on load; malformed or out-of-range entries are repaired or safely reset with user warning | `src/utils/storage.ts`, `src/context/CareerOSContext.tsx` |
| Request Bounds & Rate Limiting | Express JSON parser capped at `256kb`; per-client sliding-window limiter (`30` requests/min) protects `/api/ai/*` routes; client requests use `AbortController` timeouts and in-flight deduplication | `server.ts`, `src/services/aiClient.ts`, `src/utils/aiCache.ts` |
| HTTP Response Headers | `x-powered-by` disabled; `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy` applied | `server.ts` |

## PoC Verification

- **Reverse-Proxy Rate Limiter Client Scoping (`server.ts`):** Verified with `app.set('trust proxy', 1)` that simulated requests carrying distinct rightmost `X-Forwarded-For` client addresses are tracked in separate rate-limit buckets rather than sharing the reverse-proxy socket IP, while rejecting malformed JSON payloads (`400`) and oversized bodies (`413`) cleanly without leaking stack traces or credentials.
