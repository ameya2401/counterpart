# Product Specification

## 1. Overview

Counterpart is a single-scenario AI voice sales training application. A sales representative conducts a turn-based voice renewal call with a fictional AI customer (**Neha**) and receives a structured coaching report upon ending the call.

---

## 2. Voice Session Lifecycle

The client session operates as an explicit state machine:

1. **`idle` (Pre-session):**
   - Displays Counterpart branding, scenario title, brief description, fictional product reference card, Chrome desktop compatibility note, and a **Start Session** action.
2. **`initializing` / `thinking` (Opening or Turn Processing):**
   - Starting the session initializes speech support checks, triggers the opening customer turn (either pre-defined/generated opening objection), and prevents premature microphone capture while the AI prepares to speak.
3. **`speaking` (AI Customer Speaking):**
   - Browser `speechSynthesis` plays Neha's response aloud.
   - Microphone recognition **must remain off** during playback to prevent self-echo.
   - Transcript updates immediately with Neha's text so the user can read along.
4. **`listening` (Representative Turn):**
   - Automatically starts after `utterance.onend` (or when the user manually triggers/re-triggers mic capture).
   - Captures the user's spoken turn via Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`).
   - Provides a text input fallback whenever speech recognition is unsupported, denied, or fails.
5. **`thinking` (Waiting for Gemini):**
   - Triggered when a non-empty user transcript is finalized or submitted via text fallback.
   - Sends conversation history to `POST /api/customer-turn`.
   - User turn is already safely stored in transcript state before the API request starts.
6. **`ended` / `evaluating` (Generating Coaching Report):**
   - Triggered when the user clicks **End Session**.
   - Immediately stops active speech recognition and cancels any ongoing speech synthesis.
   - Sends the full transcript to `POST /api/evaluate`.
7. **`report` (Post-session Coaching):**
   - Displays the structured coaching report alongside transcript evidence and copy/download actions, plus an option to start a new practice session.
8. **`error` (Recoverable Error State):**
   - Displays an honest, clear error message if microphone access, speech recognition, or an API route fails—without fabricating AI responses or losing the existing transcript.

---

## 3. Customer Persona Behaviour (Neha)

- **Role:** Existing family health insurance policyholder considering switching due to a cheaper quote.
- **Personality:** Initially sceptical, slightly impatient, price-conscious, practical—never cartoonishly hostile or immediately agreeable.
- **Gradual Disclosure Rules:**
  - Opens focused on her higher renewal premium vs. a cheaper competing quote.
  - Does **not** volunteer all concerns immediately.
  - Reveals hidden context only when the rep asks relevant discovery questions:
    - She hasn't verified whether the competing policy's benefits match her current coverage.
    - She values continuity (avoiding reset waiting periods / hassle of switching) if the value is clearly explained.
    - She wants plain-English clarity on what she is actually paying for (e.g., restoration benefit and waiting period details).
- **Fictional Policy Ground Truth:**
  - Sum insured: ₹10 lakh
  - Annual premium: ₹18,400
  - Restoration benefit: One restoration per policy year after the base sum insured is exhausted
  - Selected-condition waiting period: 24 months
  - Competitor coverage: Unknown (rep must not invent or assume equivalence)
- **Conversational Realism:** Short, natural spoken turns (typically 1–3 sentences) suited for voice playback.

---

## 4. Conversation Handling & Edge Cases

- **Empty Transcripts:** Whitespace-only or empty speech recognition results are ignored gracefully; the user is informed if nothing was heard and can speak again or type.
- **Recognition Errors:** `no-speech`, `aborted`, `audio-capture`, and `not-allowed` are mapped to clear UI messages without infinite auto-restart loops.
- **Unsupported Browser:** If `SpeechRecognition` / `webkitSpeechRecognition` is missing, the app clearly states that Chrome desktop is recommended for voice and automatically enables the text input fallback.
- **API Failures:**
  - If `/api/customer-turn` fails, the rep's latest turn remains visible in the transcript and a **Retry** button lets them re-send without restarting the call.
  - If `/api/evaluate` fails, the transcript remains intact and downloadable, and a **Retry Evaluation** button lets them retry generating the report.

---

## 5. Transcript Requirements

- Chronological list of turns identifying speaker (`Neha (Customer)` vs. `You (Representative)`), message text, and turn index/timestamp.
- Live interim speech text (if shown) is clearly distinguished from finalized turns and never persisted as a finalized turn until recognized.
- Transcript persists in React memory across error states and into the report screen until the user explicitly starts a fresh session.

---

## 6. Evaluation Criteria & Coaching Report

When the session ends, Gemini evaluates the full transcript against 5 practical sales coaching dimensions:

1. **Needs Discovery:** Did the rep ask open, relevant questions to uncover why Neha wants to switch and what matters beyond price?
2. **Objection Handling:** Did the rep acknowledge Neha's price concern calmly and address scepticism without getting defensive or merely discounting?
3. **Product Accuracy:** Did the rep state the fictional policy facts accurately (₹10 lakh sum insured, ₹18,400 premium, 1 restoration/year after base exhaustion, 24-month selected-condition waiting period) without fabricating competitor terms?
4. **Communication Clarity:** Was the rep concise, structured, jargon-light, and easy to follow over voice?
5. **Next Step:** Did the rep propose a reasonable, concrete next step (e.g., comparing coverage line-by-line before deciding)?

**Coaching Report Output Fields:**
- Overall performance score (0–100) and brief summary verdict
- Category breakdown (name, score out of 10 or 100, concise rationale, and verbatim transcript evidence quote where applicable)
- **What went well** (bulleted, transcript-grounded observations)
- **What could improve** (bulleted, actionable gaps)
- **One recommended practice action** (a single specific drill for the next attempt)
- **Export actions:** Copy report to clipboard and download report (e.g., `.md` or `.txt`)

---

## 7. Acceptance Criteria

- [ ] User can view the scenario and fictional product reference card before starting.
- [ ] Starting a session plays Neha's opening objection aloud and displays it in the transcript.
- [ ] In Chrome desktop with mic permission, speaking sends a turn to `/api/customer-turn`, displays Neha's reply, speaks it aloud, and resumes listening after playback ends.
- [ ] Text fallback allows completing an entire conversation and evaluation when mic/speech recognition is unavailable.
- [ ] Gemini API key never appears in client bundles or network responses.
- [ ] Ending a session with at least one representative turn produces a structured coaching report via `/api/evaluate` grounded in actual transcript quotes.
- [ ] User can copy and download the coaching report.
- [ ] API failures, mic denials, and empty transcripts produce clear, honest error/recovery states without losing the transcript.
