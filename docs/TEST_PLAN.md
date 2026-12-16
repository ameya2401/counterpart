# Manual Test Plan

Target environment: **Chrome Desktop** (`http://localhost:3000` or HTTPS Vercel deployment).
Record actual execution results in `docs/FAILURE_LOG.md`. Do not mark any case as passed until verified directly after final edits.

---

## TC-01: Microphone Permission (Phase 1+)
- **Steps:** Open Counterpart in Chrome desktop, click **Start Voice Session**, and observe the browser microphone permission prompt.
  - Variant A: Click **Allow**.
  - Variant B: Click **Block / Deny**.
- **Expected:**
  - Variant A: Session transitions to speaking Neha's opening line, then enters `Listening` (`en-IN`) after TTS ends.
  - Variant B: App shows a clear, honest microphone-permission notice and keeps text input fallback active (`Not Voice`) so the session can continue.

## TC-02: Starting a Conversation (Phase 1+)
- **Steps:** Load the home screen, review the scenario description and fictional product reference card (`₹10 lakh`, `₹18,400`, 1 restoration / policy year, 24 months), and click **Start Voice Session**.
- **Expected:**
  - Neha's opening objection appears in the transcript and plays aloud via `speechSynthesis`.
  - Microphone does **not** activate while Neha is speaking (`Speaking` state).

## TC-03: Speech Recognition (Phase 1+)
- **Steps:** Wait for Neha's opening line to finish playing. Once status indicates `Listening` (`en-IN`), speak a clear response (e.g., *"I understand the renewal looks higher—could you share what the competing quote covers?"*). Also test staying silent until recognition times out.
- **Expected:**
  - Interim text previews live and final spoken words appear once as a `You (Representative)` turn in the transcript (no duplicate submissions).
  - Silence / empty transcripts do **not** trigger customer responses; the UI shows a `no-speech` notice and lets the user click **Speak Turn** or use text fallback.

## TC-04: AI Responses (Phase 1 Mock / Phase 2 `/api/customer-turn`)
- **Steps:** Conduct a 3–5 turn conversation covering price objection, discovery questions, and fictional policy details (up to the 12-turn limit).
- **Expected:**
  - Neha stays in character (price-conscious, slightly sceptical, asks relevant questions, challenges weak generic answers).
  - Neha reveals hidden concerns (not checking competitor fine print, parents on policy, waiting period continuity) gradually rather than all at once.
  - Phase 2: Responses arrive via `POST /api/customer-turn` from Gemini Interactions API.

## TC-05: Speech Playback (`window.speechSynthesis`, Phase 1+)
- **Steps:** Observe audio playback for each AI reply across multiple turns.
- **Expected:**
  - Each reply is spoken aloud cleanly without clipping or overlapping previous audio.
  - Microphone remains paused during playback and automatically resumes `Listening` only after `utterance.onend`.

## TC-06: Conversation Ending & 12-Turn Limit (Phase 1+)
- **Steps:**
  - Variant A: Click **End Session** while in `Listening` or `Speaking` state.
  - Variant B: Complete 12 representative turns.
- **Expected:**
  - Active speech recognition aborts immediately and any ongoing `speechSynthesis` audio cancels immediately.
  - Phase 1: Transitions cleanly to `Session Ended` and displays the Phase 1 Report Placeholder while keeping the full transcript visible and copyable.
  - Phase 2: Transitions to evaluating and calls `POST /api/evaluate`.

## TC-07: Transcript Accuracy & Integrity (Phase 1+)
- **Steps:** Review the full transcript during the call, after clicking **End Session**, and after triggering a simulated API/turn failure (Phase 2 offline mode).
- **Expected:**
  - All speaker labels (`Neha (Customer)` vs `You (Representative)`), `[Text]` badges, timestamps, and turn order match what occurred.
  - Transcript remains intact after session end and on error.

## TC-08: Evaluation & Coaching Report (Phase 2 `/api/evaluate`)
- **Steps:** Complete a session with deliberate strengths and deliberate gaps (e.g., forgetting to mention the 24-month waiting period) and inspect the generated coaching report.
- **Expected:**
  - Report displays overall score, category scores, verbatim quotes from the actual transcript, strengths, improvements, and one concrete recommended practice action.
  - Feedback accurately reflects what happened in that specific transcript (no hallucinated quotes).

## TC-09: API Failures (Phase 2)
- **Steps:** Temporarily misconfigure `GEMINI_API_KEY` or disconnect network, then send a turn and/or end a session.
- **Expected:**
  - App displays an honest error message (no fabricated AI reply or fake coaching score).
  - Transcript remains intact and accessible; retry controls work once the API key/network is restored.

## TC-10: Unsupported Browsers & Text Fallback (Phase 1+)
- **Steps:** Open Counterpart in a browser without `SpeechRecognition` (e.g., Firefox, or Chrome with mic blocked), start a session, and complete 2+ turns via the text input fallback.
- **Expected:**
  - App clearly labels the text input as `Text Input Fallback` (not pretending to be voice), marks sent turns with `[Text]`, and lets the full conversation + End Session flow complete cleanly.

## TC-11: Downloading and Copying the Report (Phase 1 Transcript Copy / Phase 2 Full Report Export)
- **Steps:**
  - Phase 1: On the ended session placeholder, click **Copy Transcript**.
  - Phase 2: On the completed coaching report screen, click **Copy Report** and **Download Report**.
- **Expected:**
  - Phase 1: **Copy Transcript** copies the formatted transcript to the clipboard and confirms `Copied Transcript`.
  - Phase 2: **Copy Report** and **Download Report** export the full scored coaching report cleanly.
