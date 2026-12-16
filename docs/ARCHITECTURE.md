# System Architecture

## 1. High-Level Overview

Counterpart uses a thin Next.js App Router architecture:
- **Browser client** manages the UI state machine, in-memory transcript, Web Speech API recognition (`SpeechRecognition` / `webkitSpeechRecognition`), and speech synthesis (`window.speechSynthesis`).
- **Next.js API routes** (`/api/customer-turn` and `/api/evaluate`) act as the sole boundary to Google Gemini via the official `@google/genai` SDK (`^3.10.0`), ensuring `GEMINI_API_KEY` remains strictly server-side.

```mermaid
flowchart LR
    User["Sales Rep (Chrome Desktop)"] -->|Mic Audio / Text Fallback| Speech["lib/speech.ts\n(Web Speech API)"]
    Speech -->|Final Transcript Text| UI["components/voice-session.tsx\n(Session State & In-Memory Transcript)"]
    UI -->|POST /api/customer-turn| TurnAPI["app/api/customer-turn/route.ts"]
    TurnAPI -->|ai.interactions.create| Gemini["lib/gemini.ts\n(@google/genai Interactions API)"]
    Gemini -->|Customer Reply Text| TurnAPI
    TurnAPI -->|JSON Reply| UI
    UI -->|Speak Text| Speech
    Speech -->|Audio via speechSynthesis\n+ onend -> resume mic| User
    UI -->|End Session\nPOST /api/evaluate| EvalAPI["app/api/evaluate/route.ts"]
    EvalAPI -->|ai.interactions.create + response_format| Gemini
    Gemini -->|Structured JSON| EvalAPI
    EvalAPI -->|Validated Report| Report["components/session-report.tsx\n(Copy / Download)"]
```

---

## 2. Frontend Components (`app/` & `components/`)

- `app/layout.tsx` & `app/globals.css`: Loads `Geist` and `Geist_Mono` fonts and configures monochrome Vercel-inspired design tokens.
- `app/page.tsx`: Main workspace hosting the header, scenario brief, fictional product reference card, and active session / report flow.
- `components/voice-session.tsx`: Orchestrates session states (`idle`, `listening`, `thinking`, `speaking`, `evaluating`, `report`, `error`), handles turn submission, text fallback, and error recovery without discarding the transcript.
- `components/status-indicator.tsx`: Displays current session state (`Ready`, `Listening`, `Customer thinking`, `Neha speaking`, `Evaluating`, `Error`) and Chrome desktop turn-based notice.
- `components/transcript.tsx`: Renders the live scrollable conversation log between `Neha (Customer)` and `You (Representative)`.
- `components/session-report.tsx`: Renders the post-session coaching report (overall score, category scores with transcript evidence, strengths, improvements, one recommended practice action) with Copy and Download controls.

---

## 3. Browser Speech Modules (`lib/speech.ts`)

All Web Speech API interactions live in `lib/speech.ts`, separated from React rendering logic:
- **Capability detection:** Checks for `window.SpeechRecognition || window.webkitSpeechRecognition` and `window.speechSynthesis`.
- **Speech Recognition:** Configures `continuous = false`, `interimResults = true` (or `false` for simple finalized turns), and `lang = "en-IN"` / `"en-US"`. Maps browser errors (`not-allowed`, `no-speech`, `audio-capture`, `network`) to user-friendly error codes.
- **Speech Synthesis:** Speaks Neha's reply via `SpeechSynthesisUtterance` and invokes callbacks on `onstart`, `onend`, and `onerror`. The UI only restarts microphone listening inside `onend` (or explicit user retry) so the microphone never records AI audio output.
- **Cleanup:** Exposes cancellation helpers to abort recognition and call `window.speechSynthesis.cancel()` when ending a session or unmounting.

---

## 4. Gemini Integration (`lib/gemini.ts`) & SDK Contract

Counterpart uses the official `@google/genai` SDK (`^3.10.0`) exclusively on the server via the **Interactions API**:

- Client initialization:
  ```ts
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  ```
- Model selection:
  ```ts
  const model = process.env.GEMINI_MODEL || "gemini-4-hydrogen";
  ```
- Verified method signature (`node_modules/@google/genai/dist/genai.d.ts`):
  ```ts
  const interaction = await ai.interactions.create({
    model,
    system_instruction,
    input,
    generation_config,
    response_format, // used on evaluation for strict JSON schema compliance
  });
  ```
- Text extraction reads `interaction.output_text` (or falls back to extracting text steps if needed) and throws an explicit error if empty.

---

## 5. Server API Routes

### `POST /api/customer-turn`
- **Input:** `{ messages: TranscriptTurn[], previousInteractionId?: string }` (validated server-side).
- **Action:** Builds system instruction from `lib/prompts.ts` + `lib/scenario.ts` and calls `ai.interactions.create(...)`.
- **Output:** `{ reply: string, interactionId?: string }` on `200 OK`; `{ error: string }` on `400`/`500`/`502`.

### `POST /api/evaluate`
- **Input:** `{ messages: TranscriptTurn[] }` (must include at least one representative turn).
- **Action:** Builds evaluation prompt from `lib/prompts.ts` + `lib/scenario.ts` and calls `ai.interactions.create(...)` with JSON schema `response_format`. Validates and parses response in `lib/evaluation.ts`.
- **Output:** `{ report: CoachingReport }` on `200 OK`; `{ error: string }` on `400`/`500`/`502`.

---

## 6. Environment Variables

| Variable | Scope | Default | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Server-only | _(required)_ | Authenticates `@google/genai` requests to Gemini |
| `GEMINI_MODEL` | Server-only | `gemini-4-hydrogen` | Selects the Gemini model passed to `ai.interactions.create` |

---

## 7. Data Flow During a Conversation

1. **Session Start:** Client enters session, displays Neha's opening objection, and speaks it via `speechSynthesis`.
2. **User Turn:** `utterance.onend` transitions state to `listening` and starts `SpeechRecognition`. User speaks; final transcript is appended to `messages[]`.
3. **AI Turn:** Client sends `messages[]` to `POST /api/customer-turn`. Server calls Gemini Interactions API and returns Neha's reply. Client appends reply to `messages[]`, transitions to `speaking`, and plays audio.
4. **Loop:** When `speechSynthesis` finishes, state returns to `listening` for the next rep turn.
5. **Session End & Evaluation:** User clicks **End Session**. Speech APIs stop immediately. Client sends `messages[]` to `POST /api/evaluate`. Server calls Gemini with structured JSON schema, validates output via `lib/evaluation.ts`, and returns the coaching report to display, copy, or download.
