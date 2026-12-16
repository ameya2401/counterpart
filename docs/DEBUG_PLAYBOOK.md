# Debug Playbook

Follow `.agents/skills/voice-agent-debugging/SKILL.md` first: **identify the exact failing layer before editing code.**

---

## 1. Microphone Not Working
- **Check:** Is the browser running on `http://localhost` or `https://`? Plain HTTP on a non-localhost origin blocks microphone access.
- **Check:** Click the padlock/tune icon in Chrome's address bar and verify **Microphone** is set to **Allow**.
- **Check:** Confirm OS default input device is selected and not muted in Windows Sound settings or held exclusively by another call app.
- **Fallback:** Use the built-in text input fallback to unblock conversation testing while fixing hardware/OS permissions.

## 2. Speech Recognition Not Starting
- **Check:** Does `window.SpeechRecognition || window.webkitSpeechRecognition` exist? (Only Chrome/Chromium desktop fully supports it.)
- **Check:** Browser console for `InvalidStateError` (happens if `.start()` is called while a previous recognition instance is still running).
- **Fix pattern:** Ensure `lib/speech.ts` guards `isListening` state and stops/aborts any active instance cleanly before starting a new turn.

## 3. Speech Recognition Restarting Unexpectedly
- **Check:** Is `recognition.onend` triggering a restart even after an error (`onerror` fires before `onend`) or after **End Session**?
- **Check:** Is recognition starting before `speechSynthesis.onend` finishes, causing the mic to record Neha's own voice?
- **Fix pattern:** Maintain an explicit `shouldResumeRef` / session status guard; never auto-restart when status is `error`, `thinking`, `speaking`, `evaluating`, or `report`.

## 4. AI Response Not Arriving
- **Check:** Browser Network tab for `POST /api/customer-turn` status code (`400`, `500`, `502`, or timeout).
- **Check:** Server terminal output (or Vercel Function logs) for validation errors or SDK exceptions.
- **Verify:** Ensure client UI shows an error state with a **Retry** button and preserves the user's latest turn in transcript state.

## 5. Gemini API Errors
- **Check:** Confirm `.env.local` exists locally with a valid `GEMINI_API_KEY` and `GEMINI_MODEL=gemini-4-hydrogen`.
- **Check:** Restart `npm run dev` after editing `.env.local`.
- **Check:** If model errors occur (`404` / unsupported model), verify the exact model ID in `GEMINI_MODEL` and check `node_modules/@google/genai/dist/genai.d.ts` for `ai.interactions.create(...)` parameters.

## 6. Speech Not Playing (`speechSynthesis`)
- **Check:** Did a user click (**Start Session**) precede the first `speechSynthesis.speak()` call? Chrome blocks autoplay speech without a user gesture.
- **Check:** Call `window.speechSynthesis.getVoices()` in DevTools console and verify system audio output isn't muted.
- **Check:** Chrome quirk—if `speechSynthesis` gets stuck in a paused/queued state after an interrupted session, call `window.speechSynthesis.cancel()` before speaking a new utterance.

## 7. Invalid Evaluation JSON
- **Check:** Server log output for the raw text returned by `/api/evaluate`.
- **Check:** Confirm `response_format` JSON schema is passed properly in `ai.interactions.create(...)` and `lib/evaluation.ts` strips accidental whitespace/code fences and validates all required fields before returning `200`.
- **Verify:** If validation still fails, `/api/evaluate` must return an explicit error status so the UI shows a **Retry Evaluation** option instead of fake scores.

## 8. Vercel Environment Variable Errors
- **Check:** Vercel Dashboard -> Project -> **Settings** -> **Environment Variables**.
- **Verify:** Both `GEMINI_API_KEY` and `GEMINI_MODEL` are defined for the active environment (`Production` and `Preview`).
- **Verify:** Trigger a fresh deployment after adding/updating environment variables, as existing builds do not pick up newly added vars automatically.
