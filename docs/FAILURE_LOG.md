# Failure & Test Log

> **Integrity Rule:** Never invent bugs, test passes, or user feedback. All entries below reflect real verified observations only.

## Automated Build, Security & API Verification

- **2026-12-16 (Phase 1):** `npm run lint` (`eslint`) — **PASSED** (exit code 0).
- **2026-12-16 (Phase 1):** `npm run build` (`next build`, Next.js 16.5.2 Turbopack + TypeScript) — **PASSED** (exit code 0).
- **2026-12-16 (Phase 1):** Automated browser DevTools verification — **BLOCKED / NOT RUN** (`Could not find DevToolsActivePort` because Chrome remote debugging was not active on host).
- **2026-12-16 (Phase 2):** `npm run lint` (`eslint`) and `npm run build` — **PASSED** after fixing `maxTotalScore` literal typing in `lib/evaluation.ts` (Issue #1).
- **2026-12-16 (Phase 3):** `npm run lint` (`eslint`) and `npm run build` after adding `isEvaluatingRef` concurrency lock, `pagehide` cleanup, and responsive spacing — **PASSED** (exit code 0).
- **2026-12-16 (Phase 3):** Client bundle secret-isolation scan (`Select-String` across `.next/static/**/*.js`) — **PASSED** (0 occurrences of `GEMINI_API_KEY`, `NEXT_PUBLIC_GEMINI`, `SERVER_PERSONAS`, or `AIza`).
- **2026-12-16 (Phase 3):** Live production server (`npx next start -p 3005`, with `GEMINI_MODEL=gemini-3.1-flash-lite` in `.env.local`) API verification — **PASSED**:
  - `GET /` -> `200`, `hasTitle: true`, `leaksKey: false`
  - `POST /api/customer-turn` (empty statement) -> `400` (`invalid_request`)
  - `POST /api/customer-turn` (turn 1) -> `200`, realistic gradual disclosure (`₹14,500`, fine print not checked)
  - `POST /api/customer-turn` (turn 2 with history) -> `200`, maintained context and revealed parents' waiting-period concern
  - `POST /api/evaluate` (0 rep turns) -> `400` (`invalid_request`)
  - `POST /api/evaluate` (valid transcript) -> `200`, `overallPercentage: 80`, `criteriaCount: 5`, verbatim transcript quote verified in `evidenceQuote`.

## Current Manual Test Status (`docs/TEST_PLAN.md`)

| Test ID | Title | Status | Notes |
| --- | --- | --- | --- |
| TC-01 | Microphone Permission | NOT TESTED | Requires live Chrome Desktop mic permission run |
| TC-02 | Starting a Conversation | NOT TESTED | Requires live Chrome Desktop UI + audio run |
| TC-03 | Speech Recognition | NOT TESTED | Requires live Chrome Desktop microphone input (`en-IN`) |
| TC-04 | AI Responses (`/api/customer-turn`) | API PASSED / UI NOT TESTED | Verified via `localhost:3005` API calls; live Chrome voice loop pending |
| TC-05 | Speech Playback (`window.speechSynthesis`) | NOT TESTED | Requires live Chrome Desktop audio run |
| TC-06 | Conversation Ending & 12-Turn Limit | NOT TESTED | Requires live Chrome Desktop UI run |
| TC-07 | Transcript Accuracy & Integrity | NOT TESTED | Requires live Chrome Desktop run |
| TC-08 | Evaluation & Coaching Report (`/api/evaluate`) | API PASSED / UI NOT TESTED | Verified JSON schema & verbatim evidence via `localhost:3005`; UI/export pending |
| TC-09 | API Failures | PARTIAL | Validated `400` input rejection and timeout handling; offline UI retry pending |
| TC-10 | Unsupported Browsers & Text Fallback | NOT TESTED | Requires live browser testing |
| TC-11 | Downloading and Copying the Report | NOT TESTED | Requires live browser export verification |

---

## Recorded Issues & Fixes

### Issue #1: `maxTotalScore` TypeScript literal mismatch in `lib/evaluation.ts`
- **Observed:** During Phase 2 `npm run build`, `lib/evaluation.ts(252,5)` failed with `error TS2322: Type 'number' is not assignable to type '25'`.
- **Cause:** `CoachingReport.maxTotalScore` in `lib/types.ts` was typed as literal `25`, while `const maxTotalScore = criteria.length * 5;` inferred `number`.
- **Fix:** Updated `lib/evaluation.ts` to `const maxTotalScore = 25 as const;` and verified `npm run lint` and `npm run build` exited `0`.

### Issue #2: `POST /api/customer-turn` timed out when `GEMINI_MODEL=gemini-4-hydrogen`
- **Observed:** During live testing against `localhost:3000`, valid requests to `/api/customer-turn` hung past 25s (`The operation has timed out`) while invalid `400` requests returned immediately.
- **Cause:** Direct Node SDK diagnostics against the Gemini API showed `ai.interactions.create` with `gemini-4-hydrogen` threw `APIConnectionTimeoutError`, whereas `ai.models.list()` succeeded in `303ms` and `gemini-3.1-flash-lite` responded in `1252ms` for both `Step[]` conversation turns and `response_format` JSON evaluation. Additionally, `lib/gemini.ts` had no explicit request timeout, causing retries to stall.
- **Fix:**
  1. Added `{ timeout: 20000, maxRetries: 1 }` and explicit `504` timeout mapping in `lib/gemini.ts` so stalled models fail cleanly instead of hanging `Processing`.
  2. Updated `.env.local` to `GEMINI_MODEL=gemini-3.1-flash-lite` (verified live on `localhost:3005`) and documented this in `README.md` and `docs/DEBUG_PLAYBOOK.md`.
