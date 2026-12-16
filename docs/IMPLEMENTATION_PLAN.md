# Implementation Plan

## Status Summary

- **Project Initialisation:** Complete (Next.js `16.5.2` + TypeScript + Tailwind CSS + `@google/genai` `^3.10.0`, directory layout, `AGENTS.md`, `SKILL.md`, `.env.example`, `.gitignore`, and `docs/` created; `DESIGN-vercel.md` preserved).
- **Phase 1:** Code & production build complete (`npm run lint` and `npm run build` passed; live Chrome voice/mic test pending manual run)
- **Phase 2:** Pending
- **Phase 3:** Pending

---

## Phase 1: Voice Experience and UI

Build the client-side scenario presentation, turn-based Web Speech API layer, transcript view, text fallback, and monochrome UI following `DESIGN_SYSTEM.md` and `DESIGN-vercel.md`.

- [x] Define shared TypeScript interfaces (`TranscriptTurn`, `SessionStatus`, `CoachingReport`, `CategoryScore`, `SpeechError`) in `lib/types.ts`.
- [x] Populate fictional scenario metadata, opening line, `en-IN` default recognition language, 12-turn cap, and product reference facts in `lib/scenario.ts`.
- [x] Create temporary separated mock customer response logic (`getMockCustomerReply`) in `lib/mock-customer.ts` for Phase 1 testing without an API key.
- [x] Build `lib/speech.ts` isolating `SpeechRecognition` / `webkitSpeechRecognition` and `window.speechSynthesis` (capability checks, `getUserMedia` mic permission check, `en-IN` single-turn recognition, TTS playback with `onend` hook, cancellation cleanup, error mapping).
- [x] Update `app/globals.css` and `app/layout.tsx` with Geist Sans / Geist Mono and `DESIGN-vercel.md` monochrome surface/ink/hairline tokens.
- [x] Build `components/status-indicator.tsx` showing live turn-based status (`idle`, `listening`, `processing`, `speaking`, `ended`, `error`), active speaker, and turn counter (`0/12`).
- [x] Build `components/transcript.tsx` displaying chronological turns (`Neha (Customer)` vs `You (Representative)`), `[Text]` indicator when fallback is used, and live interim speech text.
- [x] Build `components/session-report.tsx` (Phase 1 initial report placeholder showing preserved session turn counts, Phase 2 evaluation preview, Copy Transcript, and Start New Session).
- [x] Build `components/voice-session.tsx` integrating `lib/speech.ts`, mic permission handling, auto-listening after TTS `onend`, duplicate-turn guards, 12-turn limit, and clearly labeled text-input fallback.
- [x] Build `app/page.tsx` with Counterpart branding, scenario summary, fictional product reference card, and active voice session workspace.
- [x] Verify static checks (`npm run lint` and `npm run build` passed with zero errors).
- [ ] Run manual Chrome desktop voice + text fallback check (`TC-01`, `TC-02`, `TC-03`, `TC-05`, `TC-06`, `TC-07`, `TC-10`) and log results in `docs/FAILURE_LOG.md`.

---

## Phase 2: Gemini Integration and Evaluation

Connect server-side Gemini Interactions API routes for realistic customer roleplay and structured post-session coaching evaluation.

- [ ] Write customer persona prompt (gradual disclosure, scepticism, fictional policy rules) and coaching evaluation prompt in `lib/prompts.ts`.
- [ ] Implement server-only `@google/genai` Interactions API wrapper (`ai.interactions.create`) in `lib/gemini.ts` reading `GEMINI_API_KEY` and `GEMINI_MODEL` (`gemini-4-hydrogen` default).
- [ ] Implement `lib/evaluation.ts` with JSON schema definition and strict runtime validation/parsing for coaching reports.
- [ ] Implement `POST /api/customer-turn` (`app/api/customer-turn/route.ts`) with input validation and honest HTTP error responses (no fabricated replies).
- [ ] Implement `POST /api/evaluate` (`app/api/evaluate/route.ts`) validating transcript length and returning structured `CoachingReport` JSON.
- [ ] Replace `getMockCustomerReply` in `components/voice-session.tsx` with `/api/customer-turn` and `/api/evaluate`, preserving the transcript and offering retry actions on API failure.
- [ ] Upgrade `components/session-report.tsx` to display overall score, category scores, verbatim transcript evidence, strengths, improvements, one recommended practice action, and Copy / Download actions.
- [ ] Verify Phase 2 (`npm run lint`, `npm run build`, end-to-end voice + text fallback + evaluation flow).

---

## Phase 3: Testing, Documentation, and Deployment

Execute the manual test suite, record real outcomes honestly, polish edge cases, and deploy to Vercel.

- [ ] Run every test case in `docs/TEST_PLAN.md` in Chrome desktop and a non-Web-Speech browser (or denied-mic mode).
- [ ] Record actual pass/fail results, bugs encountered, root causes, and fixes in `docs/FAILURE_LOG.md`.
- [ ] Update `docs/DEBUG_PLAYBOOK.md` and `docs/IMPLEMENTATION_PLAN.md` with any findings from testing.
- [ ] Verify `GEMINI_API_KEY` is never bundled in client output (`npm run build` check + browser DevTools network/source check).
- [ ] Deploy to Vercel with `GEMINI_API_KEY` and `GEMINI_MODEL` configured in Vercel Project Environment Variables.
- [ ] Re-verify live Vercel deployment in Chrome desktop (mic permission over HTTPS, voice loop, evaluation report, copy/download).
- [ ] Perform a dry run using `docs/DEMO_SCRIPT.md`.
