# Debug Playbook

Follow `.agents/skills/voice-agent-debugging/SKILL.md` first: **identify the exact failing layer before editing code.**

---

## 1. Microphone Not Working
- **Check:** Is the browser running on `http://localhost` or `https://`? Plain HTTP on a non-localhost origin blocks microphone access.
- **Check:** Click the padlock/tune icon in Chrome's address bar and verify **Microphone** is set to **Allow**.
- **Check:** Confirm OS default input device is selected and not muted in Windows Sound settings or held exclusively by another call app.
- **Fallback:** Use the built-in **Text Input Fallback** to unblock conversation testing while fixing hardware/OS permissions.

## 2. Speech Recognition Not Starting
- **Check:** Does `window.SpeechRecognition || window.webkitSpeechRecognition` exist? (Only Chrome/Chromium desktop fully supports it.)
- **Check:** Browser console for `InvalidStateError` (happens if `.start()` is called while a previous recognition instance is still running).
- **Fix pattern:** `lib/speech.ts` enforces `continuous = false`, tracks `settled`, refuses to start while `speechSynthesis.speaking` is true, and aborts any prior handle in `components/voice-session.tsx` before starting a new turn.

## 3. Speech Recognition Restarting Unexpectedly
- **Check:** Is `recognition.onend` triggering a restart even after an error (`onerror` fires before `onend`) or after **End Session**?
- **Check:** Is recognition starting before `speechSynthesis.onend` finishes, causing the mic to record Neha's own voice?
- **Fix pattern:** `sessionRunIdRef` increments on session start/end/reset so stale callbacks exit immediately, and recognition only starts inside `speakCustomerResponse`'s `onEnd` when `status` is ready for the rep's turn.

## 4. AI Response Not Arriving / Stuck in `Processing`
- **Check:** Browser Network tab for `POST /api/customer-turn` status code (`400`, `429`, `500`, `502`, `504`).
- **Known Cause Observed:** If `GEMINI_MODEL` is set to a stalled/unavailable model ID (observed locally with `gemini-4-hydrogen`), `ai.interactions.create` can time out. `lib/gemini.ts` now enforces a `20000ms` timeout and returns `504`.
- **Check:** Server terminal output (or Vercel Function logs) for `GeminiServiceError` codes.
- **Verify:** Client preserves the user's latest turn in transcript state and displays **Retry Last Turn**.

## 5. Gemini API Errors
- **Check:** Confirm `.env.local` exists locally with a valid `GEMINI_API_KEY` and an active `GEMINI_MODEL` (for example `gemini-3.1-flash-lite` verified via `ai.models.list()`).
- **Check:** Restart `npm run dev` after editing `.env.local`.
- **Check:** If model errors occur (`404` / timeout), verify available models via `@google/genai` `ai.models.list()` and inspect `node_modules/@google/genai/dist/genai.d.ts` for `ai.interactions.create(...)` parameters.

## 6. Speech Not Playing (`speechSynthesis`)
- **Check:** Did a user click (**Start Voice Session**) precede the first `speechSynthesis.speak()` call? Chrome blocks autoplay speech without a user gesture.
- **Check:** Call `window.speechSynthesis.getVoices()` in DevTools console and verify system audio output isn't muted.
- **Check:** Chrome quirk—if `speechSynthesis` gets stuck in a paused/queued state after an interrupted session, `lib/speech.ts` calls `window.speechSynthesis.cancel()` before speaking a new utterance.

## 7. Invalid Evaluation JSON
- **Check:** Server log output for `[/api/evaluate] Invalid evaluation JSON`.
- **Check:** Confirm `EVALUATION_RESPONSE_FORMAT` (`type: "text"`, `mime_type: "application/json"`, `schema`) is passed in `ai.interactions.create(...)` and `parseAndValidateCoachingReport` in `lib/evaluation.ts` strips accidental code fences and validates all 5 criteria (`0–5`).
- **Verify:** If validation still fails, `/api/evaluate` returns `502` (`invalid_evaluation_json`) so the UI displays **Retry Evaluation** while keeping the transcript intact.

## 8. Vercel Environment Variable Errors
- **Check:** Vercel Dashboard -> Project -> **Settings** -> **Environment Variables**.
- **Verify:** Both `GEMINI_API_KEY` and `GEMINI_MODEL` (e.g. `gemini-3.1-flash-lite`) are defined for **Production** and **Preview**.
- **Verify:** Trigger a fresh deployment after adding or updating environment variables.
