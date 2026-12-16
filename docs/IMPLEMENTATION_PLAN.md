# Implementation Plan

## Status Summary

- **Project Initialisation:** Complete (Next.js `16.5.2` + TypeScript + Tailwind CSS + `@google/genai` `^3.10.0`, directory layout, `AGENTS.md`, `SKILL.md`, `.env.example`, `.gitignore`, and `docs/` created; `DESIGN-vercel.md` preserved).
- **Phase 1:** Complete (`npm run lint` and `npm run build` passed).
- **Phase 2:** Complete (`npm run lint`, `npm run build`, and client-bundle isolation check passed).
- **Phase 3:** Build, API, security, and documentation checks complete; live Chrome Desktop voice/UI test, Vercel deployment, and real-person testing await execution.

---

## Phase 1: Voice Experience and UI

Build the client-side scenario presentation, turn-based Web Speech API layer, transcript view, text fallback, and monochrome UI following `DESIGN_SYSTEM.md` and `DESIGN-vercel.md`.

- [x] Define shared TypeScript interfaces (`TranscriptTurn`, `SessionStatus`, `CoachingReport`, `CriterionScore`, `SpeechError`) in `lib/types.ts`.
- [x] Populate fictional scenario metadata, opening line, `en-IN` default recognition language, 12-turn cap, and product reference facts in `lib/scenario.ts`.
- [x] Create temporary separated mock customer response logic (`getMockCustomerReply`) in `lib/mock-customer.ts` for Phase 1 testing without an API key (removed in Phase 2 once replaced by `/api/customer-turn`).
- [x] Build `lib/speech.ts` isolating `SpeechRecognition` / `webkitSpeechRecognition` and `window.speechSynthesis` (capability checks, `getUserMedia` mic permission check, `en-IN` single-turn recognition, TTS playback with `onend` hook, cancellation cleanup, error mapping).
- [x] Update `app/globals.css` and `app/layout.tsx` with Geist Sans / Geist Mono and `DESIGN-vercel.md` monochrome surface/ink/hairline tokens.
- [x] Build `components/status-indicator.tsx` showing live turn-based status (`idle`, `listening`, `processing`, `speaking`, `evaluating`, `ended`, `error`), active speaker, and turn counter (`0/12`).
- [x] Build `components/transcript.tsx` displaying chronological turns (`Neha (Customer)` vs `You (Representative)`), `[Text]` indicator when fallback is used, and live interim speech text.
- [x] Build `components/session-report.tsx` (Phase 1 placeholder upgraded to full Phase 2 coaching report).
- [x] Build `components/voice-session.tsx` integrating `lib/speech.ts`, mic permission handling, auto-listening after TTS `onend`, duplicate-turn guards, 12-turn limit, and clearly labeled text-input fallback.
- [x] Build `app/page.tsx` with Counterpart branding, scenario summary, fictional product reference card, and active voice session workspace.
- [x] Verify static checks (`npm run lint` and `npm run build` passed with zero errors).

---

## Phase 2: Gemini Integration and Evaluation

Connect server-side Gemini Interactions API routes for realistic customer roleplay and structured post-session coaching evaluation.

- [x] Store server-side customer persona & hidden context (`SERVER_PERSONAS` / `getServerCustomerPersona`) in `lib/scenario.ts`, and add Phase 2 request/response/report types in `lib/types.ts`.
- [x] Write customer roleplay prompt (`buildCustomerSystemPrompt`, `buildCustomerConversationSteps`) and coaching evaluation prompt (`buildEvaluationSystemPrompt`, `buildEvaluationInputPrompt`) in `lib/prompts.ts`.
- [x] Implement server-only `@google/genai` Interactions API wrapper (`ai.interactions.create` with `store: false`, `20000ms` timeout) in `lib/gemini.ts` reading `GEMINI_API_KEY` and `GEMINI_MODEL`.
- [x] Implement `lib/evaluation.ts` with `EVALUATION_RESPONSE_FORMAT` JSON schema and strict runtime validation (`parseAndValidateCoachingReport`) computing overall percentage from the five 0–5 scores.
- [x] Implement `POST /api/customer-turn` (`app/api/customer-turn/route.ts`) with request validation, scenario lookup, and honest HTTP error responses (no fabricated replies).
- [x] Implement `POST /api/evaluate` (`app/api/evaluate/route.ts`) validating transcript length and returning validated `CoachingReport` JSON.
- [x] Replace Phase 1 mock in `components/voice-session.tsx` with `/api/customer-turn` and `/api/evaluate`, preserving the transcript and offering **Retry Last Turn** / **Retry Evaluation** actions on API failure.
- [x] Upgrade `components/session-report.tsx` to display overall percentage/total score, customer main concern, price objection handling status, all 5 criteria (`0–5` with rationale and verbatim evidence quotes), strengths, missed opportunities, specific improvement, recommended practice objective, coaching note, and Copy / Download (`.md`) actions.
- [x] Verify Phase 2 static checks (`npm run lint`, `npm run build`, and `.next/static` secret-isolation check passed).

---

## Phase 3: Testing, Documentation, and Deployment

Execute the verification suite, harden concurrency & cleanup, update all documentation, and deploy to Vercel.

- [x] Audit & harden concurrency/cleanup (`isEvaluatingRef` single-flight evaluation lock, `pagehide` cleanup for mic & speech synthesis, responsive mobile spacing).
- [x] Verify live production build (`npm run lint`, `npm run build`, `npx next start -p 3005`) and test `/`, `/api/customer-turn` (400 & multi-turn 200), and `/api/evaluate` (400 & 200 JSON report with verbatim transcript evidence).
- [x] Verify `GEMINI_API_KEY` is never bundled in client output (`.next/static/**/*.js` scan passed; `.env.local` ignored by Git; `.env.example` contains placeholders only).
- [x] Update `README.md`, `ARCHITECTURE.md`, `TEST_PLAN.md`, `DEBUG_PLAYBOOK.md`, `FAILURE_LOG.md`, `DECISIONS.md`, `DEMO_SCRIPT.md`, `PRIVACY.md`, and `IMPLEMENTATION_PLAN.md`.
- [ ] Deploy to Vercel with `GEMINI_API_KEY` and `GEMINI_MODEL` configured in Vercel Project Environment Variables.
- [ ] Run manual Chrome Desktop voice + fallback checks (`TC-01`–`TC-11` in `docs/TEST_PLAN.md`) and real-person testing on the deployed HTTPS URL; record actual outcomes in `docs/FAILURE_LOG.md` and `docs/TEST_PLAN.md`.
- [ ] Record the 3-minute demo walkthrough following `docs/DEMO_SCRIPT.md`.
