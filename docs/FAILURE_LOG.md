# Failure & Test Log

> **Integrity Rule:** Never invent bugs, test passes, or user feedback. All entries below reflect real verified observations only.

## Automated Build & Static Checks

- **2026-12-16 (Phase 1):** `npm run lint` (`eslint`) — **PASSED** (exit code 0).
- **2026-12-16 (Phase 1):** `npm run build` (`next build`, Next.js 16.5.2 Turbopack + TypeScript) — **PASSED** (exit code 0, static route `/` compiled cleanly).
- **2026-12-16 (Phase 1):** Automated browser DevTools verification — **NOT RUN / BLOCKED** (`Could not find DevToolsActivePort` because Chrome remote debugging was not enabled on host).
- **2026-12-16 (Phase 2):** `npm run lint` (`eslint`) — **PASSED** (exit code 0).
- **2026-12-16 (Phase 2):** `npm run build` (`next build`, Next.js 16.5.2 Turbopack + TypeScript) — **PASSED** after fixing a TypeScript literal type mismatch in `lib/evaluation.ts` (see Issue #1 below). Compiled `/`, `/api/customer-turn`, and `/api/evaluate`.
- **2026-12-16 (Phase 2):** Client bundle secret-isolation scan (`Select-String` across `components/*.tsx`, `app/page.tsx`, `app/layout.tsx`, `lib/speech.ts`, and `.next/static/**/*.js`) — **PASSED** (0 occurrences of `GEMINI_API_KEY`, `NEXT_PUBLIC_GEMINI`, `lib/gemini`, or `SERVER_PERSONAS`).

## Current Manual Test Status (`docs/TEST_PLAN.md`)

| Test ID | Title | Status | Notes |
| --- | --- | --- | --- |
| TC-01 | Microphone Permission | NOT TESTED | Pending live Chrome Desktop run |
| TC-02 | Starting a Conversation | NOT TESTED | Pending live Chrome Desktop run |
| TC-03 | Speech Recognition | NOT TESTED | Pending live Chrome Desktop microphone input (`en-IN`) |
| TC-04 | AI Responses (`/api/customer-turn`) | NOT TESTED | Pending live Gemini API run |
| TC-05 | Speech Playback (`window.speechSynthesis`) | NOT TESTED | Pending live Chrome Desktop audio run |
| TC-06 | Conversation Ending & 12-Turn Limit | NOT TESTED | Pending live Chrome Desktop run |
| TC-07 | Transcript Accuracy & Integrity | NOT TESTED | Pending live Chrome Desktop run |
| TC-08 | Evaluation & Coaching Report (`/api/evaluate`) | NOT TESTED | Pending live Gemini API run |
| TC-09 | API Failures | NOT TESTED | Pending live failure-mode testing |
| TC-10 | Unsupported Browsers & Text Fallback | NOT TESTED | Pending live browser testing |
| TC-11 | Downloading and Copying the Report | NOT TESTED | Pending live Chrome Desktop export verification |

---

## Recorded Issues & Fixes

### Issue #1: `maxTotalScore` TypeScript literal mismatch in `lib/evaluation.ts`
- **Observed:** During Phase 2 `npm run build` TypeScript check, `lib/evaluation.ts(252,5)` failed with `error TS2322: Type 'number' is not assignable to type '25'`.
- **Cause:** `CoachingReport.maxTotalScore` in `lib/types.ts` was typed as literal `25`, while `const maxTotalScore = criteria.length * 5;` inferred `number`.
- **Fix:** Updated `lib/evaluation.ts` line 246 to `const maxTotalScore = 25 as const;` and re-ran `npm run lint` and `npm run build`, both exiting with code `0`.
