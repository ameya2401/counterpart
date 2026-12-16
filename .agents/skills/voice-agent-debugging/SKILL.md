---
name: voice-agent-debugging
description: Diagnose and fix microphone, Web Speech API recognition/synthesis, Gemini Interactions API, transcript state, and coaching evaluation JSON errors in Counterpart. Always identify the root cause before editing unrelated files.
---

# Voice Agent Debugging Skill

Use this skill whenever debugging issues in Counterpart across browser voice capture, speech synthesis, API routes, transcript state, or structured evaluation output.

## Core Debugging Rule

Identify the exact failing layer and root cause before modifying any code. Do not edit unrelated components, prompts, or configuration files speculatively.

Check layers in order:
1. Browser capability & permissions (`SpeechRecognition` / `webkitSpeechRecognition`, `speechSynthesis`, `navigator.mediaDevices`)
2. Client session state machine (`idle` -> `listening` -> `thinking` -> `speaking` -> `listening` / `ended` / `error`)
3. Network request & API route boundary (`/api/customer-turn`, `/api/evaluate`)
4. Server-side Gemini Interactions API call & environment variables (`GEMINI_API_KEY`, `GEMINI_MODEL`)
5. Response parsing & validation (plain customer reply text vs. structured evaluation JSON)

---

## 1. Microphone & Permissions

Symptoms: `not-allowed`, `service-not-allowed`, `audio-capture`, or silence despite speaking.

Checklist:
- Verify the app is running in Chrome desktop over `http://localhost` or `https://` (Web Speech API and `getUserMedia` require a secure context).
- Check browser site settings for microphone permission (`chrome://settings/content/microphone`).
- Confirm an active OS input device exists and is not muted or locked by another conferencing app.
- Verify no error handler silently swallows `onerror` events from `SpeechRecognition`.
- Confirm text input fallback remains usable when microphone permission is denied or unavailable.

## 2. Speech Recognition (`SpeechRecognition` / `webkitSpeechRecognition`)

Symptoms: recognition fails to start, stops immediately, restarts in a loop, or produces empty/duplicated transcripts.

Checklist:
- Confirm `continuous = false` and `interimResults` usage match turn-based capture.
- Verify `SpeechRecognition.start()` is **never** called while `speechSynthesis.speaking` is true (to prevent self-echo loops where the AI hears its own voice).
- Check `onend` vs `onerror` ordering: Web Speech API fires `onend` after `onerror`. Ensure error states do not trigger an immediate restart loop.
- Guard against empty or whitespace-only final transcripts (`transcript.trim().length === 0`); prompt the user or resume listening cleanly without sending empty turns to `/api/customer-turn`.
- Guard against starting recognition twice (`InvalidStateError` if `start()` is called while already active).

## 3. Speech Synthesis (`window.speechSynthesis`)

Symptoms: AI response text appears in transcript, but audio does not play or microphone restarts too early.

Checklist:
- Confirm `window.speechSynthesis.speak(utterance)` is triggered after a user gesture has unlocked audio in the session (starting the voice session counts as the initial gesture).
- Check Chrome's `speechSynthesis` quirk where long utterances or backgrounded tabs stall: ensure `utterance.onend` and `utterance.onerror` both transition state cleanly, and verify `speechSynthesis.cancel()` is called on session end/unmount.
- Verify voice selection falls back gracefully when `getVoices()` returns an empty list on initial load (listen to `voiceschanged` if selecting a voice, or rely on browser default).
- Confirm microphone listening resumes **only inside** `utterance.onend` (or `onerror` fallback), never before playback finishes.

## 4. Gemini Interactions API & Server Routes

Symptoms: 500 error from `/api/customer-turn` or `/api/evaluate`, missing env var errors, or SDK method failures.

Checklist:
- Verify `GEMINI_API_KEY` and `GEMINI_MODEL` are set in `.env.local` (local) or Vercel project environment variables (production). Never expose `GEMINI_API_KEY` in client components or `NEXT_PUBLIC_*` vars.
- Inspect the installed `@google/genai` SDK types (`node_modules/@google/genai`) to verify the exact Interactions API signature (`ai.interactions.create(...)`) and response shape before changing code.
- Check server terminal logs (or Vercel Function logs) for the exact error status/message from `@google/genai`.
- Verify `/api/customer-turn` and `/api/evaluate` validate request payloads and return structured HTTP errors (`400` for invalid input, `500`/`502` for upstream failures) without fabricating AI replies.

## 5. Transcript & Session State Integrity

Symptoms: turns disappear on API error, duplicate messages appear, or session cannot end cleanly.

Checklist:
- Verify user turn is preserved in transcript state even if `/api/customer-turn` fails, with a clear retry or recovery action.
- Verify no stale closures overwrite transcript arrays during async speech callbacks (use functional state updates or refs where callbacks bind once).
- Confirm ending the session stops active recognition, cancels ongoing speech synthesis, and preserves the complete transcript for `/api/evaluate`.

## 6. Evaluation JSON Parsing

Symptoms: `/api/evaluate` fails to parse Gemini output or report UI breaks on missing fields.

Checklist:
- Inspect raw model output logged server-side when JSON parsing fails (e.g., markdown code fences around JSON or missing required keys).
- Strip/handle formatting safely or enforce structured output per the verified SDK schema, and validate parsed fields against `lib/evaluation.ts` / `lib/types.ts` before returning `200 OK`.
- Confirm the UI renders an honest error state with a retry button (and keeps the transcript downloadable/accessible) if evaluation fails.

---

## Logging & Verification Workflow

When a real bug is reproduced:
1. Reproduce the issue and capture the exact browser console error or server log.
2. Document the root cause and fix in `docs/FAILURE_LOG.md`.
3. Update `docs/DEBUG_PLAYBOOK.md` if a new failure mode was discovered.
4. Run `npm run lint` and `npm run build` (and relevant checks) after the fix.
