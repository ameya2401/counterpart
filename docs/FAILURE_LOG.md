# Failure & Test Log

> **Integrity Rule:** Never invent bugs, test passes, or user feedback. All entries below reflect real verified observations only.

## Automated Build & Static Checks

- **2026-12-16 (Phase 1):** `npm run lint` (`eslint`) — **PASSED** (exit code 0).
- **2026-12-16 (Phase 1):** `npm run build` (`next build`, Next.js 16.5.2 Turbopack + TypeScript) — **PASSED** (exit code 0, static route `/` compiled cleanly).
- **2026-12-16 (Phase 1):** Automated browser DevTools verification — **NOT RUN / BLOCKED** (`Could not find DevToolsActivePort for chrome at C:\Users\admin\AppData\Local\Google\Chrome\User Data\DevToolsActivePort` because Chrome remote debugging was not enabled on host). Manual Chrome Desktop testing is pending user execution.

## Current Manual Test Status (`docs/TEST_PLAN.md`)

| Test ID | Title | Status | Notes |
| --- | --- | --- | --- |
| TC-01 | Microphone Permission | NOT TESTED | Requires live Chrome Desktop mic permission run |
| TC-02 | Starting a Conversation | NOT TESTED | Pending manual Chrome Desktop verification |
| TC-03 | Speech Recognition | NOT TESTED | Requires live Chrome Desktop microphone input (`en-IN`) |
| TC-04 | AI Responses (`mock` / `/api/customer-turn`) | NOT TESTED | Phase 1 mock implemented; Phase 2 Gemini route pending |
| TC-05 | Speech Playback (`window.speechSynthesis`) | NOT TESTED | Pending manual Chrome Desktop audio verification |
| TC-06 | Conversation Ending & 12-Turn Limit | NOT TESTED | Pending manual Chrome Desktop verification |
| TC-07 | Transcript Accuracy & Integrity | NOT TESTED | Pending manual Chrome Desktop verification |
| TC-08 | Evaluation & Coaching Report (`/api/evaluate`) | NOT TESTED | Pending Phase 2 implementation |
| TC-09 | API Failures | NOT TESTED | Pending Phase 2 implementation |
| TC-10 | Unsupported Browsers & Text Fallback | NOT TESTED | Pending manual browser verification |
| TC-11 | Downloading and Copying the Report | NOT TESTED | Phase 1 transcript copy implemented; Phase 2 report export pending |

---

## Recorded Issues & Fixes

_No application runtime bugs observed yet (static lint and production build passed; manual Chrome testing pending)._
