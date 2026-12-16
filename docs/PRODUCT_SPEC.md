# Product Specification

## 1. Overview

Counterpart is a single-scenario AI voice sales training application. A sales representative conducts a turn-based voice renewal call with a fictional AI customer (**Neha**) and receives a structured coaching report upon ending the call.

---

## 2. Voice Session Lifecycle

The client session operates as an explicit state machine:

1. **`idle` (Pre-session):**
   - Displays Counterpart branding, scenario title, brief description, fictional product reference card, Chrome desktop compatibility note, and a **Start Voice Session** action.
2. **`speaking` (AI Customer Speaking):**
   - On session start, plays Neha's opening objection aloud; on subsequent turns, plays Neha's `/api/customer-turn` reply via browser `speechSynthesis`.
   - Microphone recognition **must remain off** during playback to prevent self-echo.
   - Transcript updates immediately with Neha's text so the user can read along.
3. **`listening` (Representative Turn):**
   - Automatically starts after `utterance.onend` (or when the user manually triggers **Speak Turn**).
   - Captures the user's spoken turn via Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`, default `en-IN`).
   - Provides a clearly labeled text input fallback (`Text Input Fallback`) whenever speech recognition is unsupported, denied, or optional.
4. **`processing` (Waiting for Gemini):**
   - Triggered when a non-empty user transcript is finalized or submitted via text fallback.
   - Sends `scenarioId`, `currentStatement`, and `history` to `POST /api/customer-turn`.
   - User turn is already safely stored in transcript state before the API request starts.
5. **`evaluating` (Generating Coaching Report):**
   - Triggered when the user clicks **End Session** (or reaches the 12-turn practice limit) with at least one representative turn recorded.
   - Immediately stops active speech recognition and cancels any ongoing speech synthesis.
   - Sends `{ scenarioId, transcript }` to `POST /api/evaluate`.
6. **`ended` (Post-session Coaching):**
   - Displays the structured coaching report alongside transcript evidence, Copy Report, Download Report (`.md`), and New Session actions—or an honest error card with **Retry Evaluation** if evaluation failed.
7. **`error` (Recoverable Error State):**
   - Displays an honest, clear error message if microphone access, speech recognition, or `/api/customer-turn` fails—preserving the transcript and offering **Retry Last Turn** / **Retry Microphone** / text fallback.

---

## 3. Customer Persona Behaviour (Neha)

- **Role:** Existing family health insurance policyholder considering switching due to a cheaper quote.
- **Personality:** Initially sceptical, slightly impatient, price-conscious, practical—never cartoonishly hostile or immediately agreeable.
- **Gradual Disclosure Rules (enforced server-side via `lib/scenario.ts` + `lib/prompts.ts`):**
  - Opens focused on her ₹18,400 renewal notice vs. a cheaper competing quote for ₹10 lakh.
  - Does **not** volunteer all concerns immediately.
  - Reveals hidden context only when the rep asks relevant discovery questions:
    - She has only seen the competitor's headline quote (~₹14,500) and hasn't verified sub-limits, waiting periods, or exclusions.
    - Her parents are covered under the family policy, so continuity without resetting waiting periods matters to her.
    - She wants plain-English clarity on what she is paying for (e.g., restoration benefit and 24-month waiting period).
- **Fictional Policy Ground Truth:**
  - Sum insured: ₹10 lakh
  - Annual premium: ₹18,400
  - Restoration benefit: One restoration per policy year after the base sum insured is exhausted
  - Selected-condition waiting period: 24 months
  - Competitor coverage: Unknown (rep must not invent or assume equivalence)
- **Conversational Realism:** Short, natural spoken turns (typically 1–3 sentences) suited for voice playback; never breaks character or coaches mid-call.

---

## 4. Conversation Handling & Edge Cases

- **Empty Transcripts:** Whitespace-only or empty speech recognition results are ignored gracefully; the user is informed if nothing was heard and can speak again or type.
- **Recognition Errors:** `no-speech`, `aborted`, `audio-capture`, and `not-allowed` are mapped to clear UI messages without infinite auto-restart loops.
- **Unsupported Browser:** If `SpeechRecognition` / `webkitSpeechRecognition` is missing, the app clearly states that Chrome desktop is recommended for voice and automatically enables the text input fallback.
- **API Failures:**
  - If `/api/customer-turn` fails (missing key, rate limit, upstream error), the rep's latest turn remains visible in the transcript and **Retry Last Turn** re-sends it without duplicating turns.
  - If `/api/evaluate` fails or returns invalid JSON, the transcript remains intact and copyable, and **Retry Evaluation** lets them retry generating the report.

---

## 5. Transcript Requirements

- Chronological list of turns identifying speaker (`Neha (Customer)` vs. `You (Representative)`), message text, `[Text]` badge when entered via fallback, and timestamp.
- Live interim speech text is clearly distinguished from finalized turns and never persisted until recognized.
- Transcript persists in React memory across error states and into the report screen until the user explicitly starts a fresh session.

---

## 6. Evaluation Criteria & Coaching Report

When the session ends (with at least 1 representative turn), Gemini evaluates the full transcript against 5 practical sales coaching criteria, each scored **0–5**:

1. **Discovery and questioning (`discovery_and_questioning`):** Uncovered why Neha wants to switch and what matters beyond price.
2. **Active listening and empathy (`active_listening_and_empathy`):** Acknowledged price concern and responded directly to what Neha said.
3. **Objection handling (`objection_handling`):** Addressed scepticism calmly without guessing competitor terms or relying on vague pitches.
4. **Product explanation accuracy (`product_explanation_accuracy`):** Accurately stated fictional policy facts (₹10 lakh sum insured, ₹18,400 premium, 1 restoration/year after base exhaustion, 24-month selected-condition waiting period) without inventing terms.
5. **Establishing a next step (`establishing_next_step`):** Proposed a reasonable, concrete next step.

**Coaching Report Output Fields (`CoachingReport` in `lib/types.ts`):**
- `overallPercentage` (`0–100%`, computed deterministically from `totalScore / 25`) and `totalScore / maxTotalScore`
- `customerMainConcern`
- `handledPriceObjection` (`handled: boolean`, `summary: string`)
- `criteria` (all 5 criteria with `score` 0–5, `rationale`, and verbatim `evidenceQuote`—explicitly stating `"Insufficient evidence in transcript"` when absent)
- `wentWell` (bulleted strengths)
- `missed` (bulleted missed opportunities)
- `specificImprovement` (one specific improvement)
- `recommendedPracticeObjective` (one recommended practice objective)
- `coachingNote` (short trainer-ready summary note)
- **Export actions:** **Copy Report** (clipboard) and **Download Report** (`.md` file)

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
