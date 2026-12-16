# Manual Test Plan

Target environment: **Chrome Desktop** (`http://localhost:3000` or HTTPS Vercel deployment).
Record actual execution results in `docs/FAILURE_LOG.md` and the blank real-person results table below. Do not mark any case as passed until verified directly in the browser.

---

## TC-01: Microphone Permission
- **Steps:** Open Counterpart in Chrome desktop, click **Start Voice Session**, and observe the browser microphone permission prompt.
  - Variant A: Click **Allow**.
  - Variant B: Click **Block / Deny**.
- **Expected:**
  - Variant A: Session transitions to speaking Neha's opening line, then enters `Listening` (`en-IN`) after TTS ends.
  - Variant B: App shows a clear, honest microphone-permission notice and keeps text input fallback active (`Not Voice`) so the session can continue.

## TC-02: Starting a Conversation
- **Steps:** Load the home screen, review the scenario description and fictional product reference card (`₹10 lakh`, `₹18,400`, 1 restoration / policy year, 24 months), and click **Start Voice Session**.
- **Expected:**
  - Neha's opening objection appears in the transcript and plays aloud via `speechSynthesis`.
  - Microphone does **not** activate while Neha is speaking (`Speaking` state).

## TC-03: Speech Recognition
- **Steps:** Wait for Neha's opening line to finish playing. Once status indicates `Listening` (`en-IN`), speak a clear response (e.g., *"I understand the renewal looks higher—could you share what the competing quote covers?"*). Also test staying silent until recognition times out.
- **Expected:**
  - Interim text previews live and final spoken words appear once as a `You (Representative)` turn in the transcript (no duplicate submissions).
  - Silence / empty transcripts do **not** send requests to `/api/customer-turn`; the UI shows a `no-speech` notice and lets the user click **Speak Turn** or use text fallback.

## TC-04: AI Responses (`/api/customer-turn`)
- **Steps:** Conduct a 4–6 turn conversation covering price objection, discovery questions, fictional policy details, and a next step.
- **Expected:**
  - Neha responds via Gemini (`POST /api/customer-turn`) in concise 1–3 sentence spoken turns.
  - Neha stays in character (price-conscious, slightly sceptical, asks relevant questions, challenges weak generic answers, never breaks character or coaches mid-call).
  - Neha reveals hidden concerns (unverified competitor fine print, parents on policy, waiting-period continuity) gradually when asked relevant questions.

## TC-05: Speech Playback (`window.speechSynthesis`)
- **Steps:** Observe audio playback for each AI reply across multiple turns.
- **Expected:**
  - Each reply is spoken aloud cleanly without clipping or overlapping previous audio.
  - Microphone remains paused during playback and automatically resumes `Listening` only after `utterance.onend`.

## TC-06: Conversation Ending & 12-Turn Limit
- **Steps:**
  - Variant A: Click **End Session** while in `Listening` or `Speaking` state after at least one representative turn.
  - Variant B: Complete 12 representative turns.
- **Expected:**
  - Active speech recognition aborts immediately and any ongoing `speechSynthesis` audio cancels immediately.
  - App transitions to `Evaluating` and calls `POST /api/evaluate` (preventing simultaneous evaluation calls).

## TC-07: Transcript Accuracy & Integrity
- **Steps:** Review the full transcript during the call, after ending the session, and after triggering an API failure on `/api/customer-turn`.
- **Expected:**
  - All speaker labels (`Neha (Customer)` vs `You (Representative)`), `[Text]` badges, timestamps, and turn order match what occurred.
  - On API error, the user's latest turn remains in the transcript and **Retry Last Turn** re-sends it cleanly without duplication.

## TC-08: Evaluation & Coaching Report (`/api/evaluate`)
- **Steps:** Complete a session with deliberate strengths and deliberate gaps (e.g., forgetting to mention the 24-month waiting period) and inspect the generated coaching report.
- **Expected:**
  - Report displays overall percentage (`sum / 25`), customer main concern, price objection assessment, and all 5 criteria scored `0–5` (`Discovery and questioning`, `Active listening and empathy`, `Objection handling`, `Product explanation accuracy`, `Establishing a next step`).
  - Each criterion includes a verbatim quote from the actual transcript (or `"Insufficient evidence in transcript"` when absent), alongside `What Went Well`, `Missed Opportunities`, `One Specific Improvement`, `Recommended Practice Objective`, and `Coaching Note`.

## TC-09: API Failures
- **Steps:** Temporarily misconfigure `GEMINI_API_KEY` or disconnect network, then send a turn and/or end a session.
- **Expected:**
  - App displays an honest error message (no fabricated AI reply or fake coaching score).
  - Transcript remains intact and accessible; **Retry Last Turn** and **Retry Evaluation** work once the API key/network is restored.

## TC-10: Unsupported Browsers & Text Fallback
- **Steps:** Open Counterpart in a browser without `SpeechRecognition` (e.g., Firefox, or Chrome with mic blocked), start a session, and complete 2+ turns via the text input fallback, then end the session.
- **Expected:**
  - App clearly labels the text input as `Text Input Fallback` (not pretending to be voice), marks sent turns with `[Text]`, and completes both `/api/customer-turn` and `/api/evaluate`.

## TC-11: Downloading and Copying the Report
- **Steps:** On the completed coaching report screen, click **Copy Report** and **Download Report**.
- **Expected:**
  - **Copy Report** copies the formatted Markdown report + transcript to the clipboard and confirms `Copied Report`.
  - **Download Report** saves `counterpart-coaching-report-YYYY-MM-DD.md` containing overall score, 5 criteria with evidence, strengths, missed opportunities, improvement, practice objective, coaching note, and transcript.

---

## Real-Person Testing Procedure

Share the deployed `https://` Vercel URL with a friend or colleague on **Chrome Desktop** (with headphones/speakers and a microphone) and give them minimal coaching beforehand:

1. **Open the deployed application** in Chrome Desktop and briefly read the Scenario Brief and Product Reference Card on the left.
2. **Start a conversation** by clicking **Start Voice Session** and allowing microphone access when Chrome prompts. Listen to Neha's opening objection.
3. **Handle the customer's price objection** across 3–5 spoken turns (discovery questions, explaining the fictional ₹10 lakh / ₹18,400 / 1 restoration / 24-month waiting period terms, and proposing a next step).
4. **Finish the session** by clicking **End Session** and waiting for the evaluation to complete.
5. **Review the feedback** on the Post-Call Coaching Report (scores, transcript quotes, strengths, missed opportunities, recommended objective) and test **Copy Report** / **Download Report**.

Ask them afterward:
- Did anything feel confusing or break during voice capture/playback?
- Did Neha feel realistic as a sceptical customer?
- Was the coaching report useful and accurate to what they actually said?

---

## Final Test Results (Real-Person Testing)

_Leave blank until a real person has completed the procedure above._

| Tester | Date | Browser / OS | Outcome | Actual Observations |
| --- | --- | --- | --- | --- |
| _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Not yet tested by an external person._ |
