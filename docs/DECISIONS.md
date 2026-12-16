# Architectural & Product Decisions

## 1. Why Next.js (App Router + TypeScript) Was Selected

- **Single codebase for UI and secure API routes:** Next.js App Router keeps React client components (`components/`) and server-only Gemini endpoints (`app/api/customer-turn/route.ts`, `app/api/evaluate/route.ts`) in one TypeScript project.
- **Zero-config Vercel deployment:** Matches the target deployment environment directly without managing a separate backend service.
- **Built-in Geist font support:** `next/font/google` provides `Geist` and `Geist_Mono` out of the box, matching `DESIGN-vercel.md`.

## 2. Why Browser-Native Web Speech APIs Were Selected

- **Zero API cost & zero server audio piping:** `SpeechRecognition` / `webkitSpeechRecognition` and `window.speechSynthesis` require no paid STT/TTS keys, no media servers, and no audio storage.
- **Sufficient for roleplay cadence:** Turn-based speech recognition + synthesis allows realistic verbal practice within a focused prototype scope.
- **Graceful degradation:** Paired with a clearly labeled **Text Input Fallback** when browser speech recognition is unavailable or microphone access is denied.

## 3. Why There Is No Database or Authentication

- **Prototype scope:** Proves the voice roleplay + coaching workflow cleanly without multi-tenant storage or account maintenance.
- **Zero PII persistence:** Keeping transcripts and coaching reports strictly in browser memory eliminates database setup and minimizes privacy exposure.
- **Portable output:** **Copy Report** and **Download Report** (`.md`) fulfill trainer-review needs without backend persistence.

## 4. Why the Prototype Is Turn-Based Instead of Full-Duplex

- **Echo prevention without acoustic AEC complexity:** Playing `speechSynthesis` while `SpeechRecognition` is active in a browser tab causes the microphone to pick up the AI's own voice, creating self-reply loops.
- **Predictable state machine:** Sequencing `speaking` -> `listening` -> `processing` -> `speaking` -> `evaluating` -> `ended` makes errors transparent, debuggable, and reliable on standard laptop speakers and mics.
- **Explicit expectation setting:** The UI states clearly that Counterpart is optimised for Chrome desktop and is turn-based rather than full-duplex/barge-in.

## 5. Why the Scenario Is Deliberately Narrow

- **Depth over breadth:** Focusing on one rich persona (**Neha**, family health insurance renewal with a cheaper competing quote) enables realistic gradual disclosure and exact policy ground truth (`₹10 lakh`, `₹18,400`, 1 restoration/year, 24-month waiting period).
- **Reliable coaching evaluation:** Scoring is tightly anchored to concrete domain expectations and verbatim transcript evidence.

## 6. Why `@google/genai` Interactions API Is Used Statelessly

- **Current SDK contract:** Uses `@google/genai` (`^3.10.0`) `ai.interactions.create(...)` on the server with `store: false` and explicit `20000ms` timeout.
- **Stateless reliability:** Passing bounded alternating `user_input` / `model_output` steps per turn ensures conversation context survives serverless cold starts and failed-turn retries without duplicating turns.
- **Model configurability:** Reads `GEMINI_MODEL` from environment variables (defaulting to `gemini-4-hydrogen`, configurable to `gemini-3.1-flash-lite` or newer models without code changes).
- **Structured evaluation output:** Uses `TextResponseFormat` (`application/json` + JSON Schema) on `/api/evaluate` plus strict runtime parsing in `lib/evaluation.ts`.
