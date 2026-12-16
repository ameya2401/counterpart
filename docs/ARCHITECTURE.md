# System Architecture

## 1. High-Level Overview

Counterpart uses a thin Next.js App Router architecture:
- **Browser client** manages the UI state machine, in-memory transcript, Web Speech API recognition (`SpeechRecognition` / `webkitSpeechRecognition`), and speech synthesis (`window.speechSynthesis`).
- **Next.js API routes** (`/api/customer-turn` and `/api/evaluate`) act as the sole boundary to Google Gemini via the official `@google/genai` SDK (`^3.10.0`), ensuring `GEMINI_API_KEY` and hidden customer persona context remain strictly server-side.

```mermaid
flowchart LR
    User["Sales Rep (Chrome Desktop)"] -->|Mic Audio / Text Fallback| Speech["lib/speech.ts\n(Web Speech API)"]
    Speech -->|Final Transcript Text| UI["components/voice-session.tsx\n(Session State & In-Memory Transcript)"]
    UI -->|POST /api/customer-turn| TurnAPI["app/api/customer-turn/route.ts"]
    TurnAPI -->|System Prompt + Alternating Steps| Gemini["lib/gemini.ts\n(@google/genai Interactions API)"]
    Gemini -->|Customer Reply Text| TurnAPI
    TurnAPI -->|JSON Reply| UI
    UI -->|Speak Text| Speech
    Speech -->|Audio via speechSynthesis\n+ onend -> resume mic| User
    UI -->|End Session\nPOST /api/evaluate| EvalAPI["app/api/evaluate/route.ts"]
    EvalAPI -->|ai.interactions.create + TextResponseFormat JSON Schema| Gemini
    Gemini -->|Structured JSON| EvalParser["lib/evaluation.ts\n(Validate & Compute %)"]
    EvalParser -->|Validated CoachingReport| Report["components/session-report.tsx\n(Copy / Download .md)"]
```

---

## 2. Frontend Components (`app/` & `components/`)

- `app/layout.tsx` & `app/globals.css`: Loads `Geist` and `Geist_Mono` fonts and configures monochrome Vercel-inspired design tokens.
- `app/page.tsx`: Responsive main workspace hosting the header, scenario brief, fictional product reference card, and active session / report flow.
- `components/voice-session.tsx`: Orchestrates session states (`idle`, `listening`, `processing`, `speaking`, `evaluating`, `ended`, `error`), enforces single-flight turn submission (`isSubmittingTurnRef`) and single-flight evaluation (`isEvaluatingRef`), cleans up mic and speech synthesis on session end, unmount, and `pagehide`, handles retry recovery without losing turns, and provides text input fallback.
- `components/status-indicator.tsx`: Displays current session state (`Ready`, `Listening`, `Processing`, `Speaking`, `Evaluating`, `Session Ended`, `Attention Needed`), active speaker, and turn count (`Turns N/12`).
- `components/transcript.tsx`: Renders the live scrollable conversation log between `Neha (Customer)` and `You (Representative)` plus live interim recognition previews.
- `components/session-report.tsx`: Renders the post-session coaching report (overall percentage & total out of 25, customer main concern, price objection handling, 5 criteria `0–5` with transcript evidence quotes, strengths, missed opportunities, specific improvement, recommended next practice objective, coaching note) with **Copy Report** and **Download Report** (`.md`) controls.

---

## 3. Browser Speech Modules (`lib/speech.ts`)

All Web Speech API interactions live in `lib/speech.ts`, separated from React rendering logic:
- **Capability & Permission Checks:** Detects `window.SpeechRecognition || window.webkitSpeechRecognition` and `window.speechSynthesis`, and probes microphone permission upfront via `navigator.mediaDevices.getUserMedia({ audio: true })` (immediately stopping tracks so Web Speech API can acquire the mic).
- **Speech Recognition:** Configures `continuous = false`, `interimResults = true`, `maxAlternatives = 1`, and `lang = "en-IN"`. Guarantees at most one final emission per recognition run and refuses to start while `speechSynthesis.speaking` is true.
- **Speech Synthesis:** Speaks Neha's reply via `SpeechSynthesisUtterance` (preferring an `en-IN` voice when available) and resumes microphone listening only inside `utterance.onend`.
- **Cleanup:** Aborts active recognition and cancels `window.speechSynthesis` on session end, component unmount, or browser `pagehide`.

---

## 4. Gemini Integration (`lib/gemini.ts`) & SDK Contract

Counterpart uses the official `@google/genai` SDK (`^3.10.0`) exclusively on the server via the **Interactions API**:

- Client initialization (`lib/gemini.ts`):
  ```ts
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  ```
- Model selection:
  ```ts
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-4-hydrogen";
  ```
- Verified method signature (`node_modules/@google/genai/dist/genai.d.ts`):
  ```ts
  const interaction = await ai.interactions.create(
    {
      model,
      system_instruction: params.systemInstruction,
      input: params.input, // Array<Step> for customer turns, formatted transcript string for evaluation
      store: false,
      generation_config: {
        max_output_tokens,
        temperature,
      },
      response_format, // { type: "text", mime_type: "application/json", schema } for evaluation
    },
    {
      timeout: 20000,
      maxRetries: 1,
    }
  );
  ```
- Text extraction reads `interaction.output_text` (or falls back to `interaction.steps` `model_output` text blocks) and throws a typed `GeminiServiceError` on missing key (`500`), rate limits (`429`), auth failures (`502`), invalid model/payload (`502`), timeouts (`504`), or empty responses (`502`).

---

## 5. Server API Routes & Domain Modules

### `lib/scenario.ts`, `lib/prompts.ts`, `lib/evaluation.ts`
- `lib/scenario.ts`: Holds public `RENEWAL_SCENARIO` constants and server-only `SERVER_PERSONAS` (`getServerCustomerPersona`) with Neha's hidden motivations and policy ground truth.
- `lib/prompts.ts`: Builds the roleplay system prompt (`buildCustomerSystemPrompt`), strictly alternating `user_input` / `model_output` conversation steps (`buildCustomerConversationSteps`), and evidence-grounded evaluation prompts (`buildEvaluationSystemPrompt`, `buildEvaluationInputPrompt`).
- `lib/evaluation.ts`: Defines `EVALUATION_RESPONSE_FORMAT` and `parseAndValidateCoachingReport`, validating all 5 criteria (`0–5`), stripping accidental code fences, rejecting malformed JSON, and computing `overallPercentage = Math.round((totalScore / 25) * 100)` deterministically.

### `POST /api/customer-turn`
- **Input:** `{ scenarioId: string, currentStatement: string, history: ConversationHistoryItem[] }` (validated and bounded server-side).
- **Action:** Loads `getServerCustomerPersona(scenarioId)`, builds roleplay prompt + alternating steps, and calls `runModelInteraction(...)`.
- **Output:** `{ reply: string }` on `200 OK`; `{ error: string, code: string }` on `400`/`429`/`500`/`502`/`504`.

### `POST /api/evaluate`
- **Input:** `{ scenarioId: string, transcript: ConversationHistoryItem[] }` (requires at least one representative turn).
- **Action:** Calls `runModelInteraction(...)` with `EVALUATION_RESPONSE_FORMAT` and validates output with `parseAndValidateCoachingReport`.
- **Output:** `{ report: CoachingReport }` on `200 OK`; `{ error: string, code: string }` on `400`/`429`/`500`/`502`/`504`.

---

## 6. Environment Variables

| Variable | Scope | Default | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Server-only | _(required)_ | Authenticates `@google/genai` requests to Gemini |
| `GEMINI_MODEL` | Server-only | `gemini-4-hydrogen` (set `gemini-3.1-flash-lite` if default stalls) | Selects the Gemini model passed to `ai.interactions.create` |

---

## 7. Data Flow During a Conversation

1. **Session Start:** Client plays `RENEWAL_SCENARIO.openingStatement` via `speechSynthesis` and records it as Turn 1.
2. **User Turn:** `utterance.onend` transitions state to `listening` and starts `SpeechRecognition` (`en-IN`). Final speech (or text fallback) appends to `transcript[]`.
3. **AI Turn:** Client sends `{ scenarioId, currentStatement, history }` to `POST /api/customer-turn`. Server calls `ai.interactions.create(...)` and returns Neha's reply. Client appends reply to `transcript[]`, transitions to `speaking`, and plays audio.
4. **Loop:** When `speechSynthesis` finishes, state returns to `listening` (up to 12 representative turns). If `/api/customer-turn` fails, the rep's turn stays preserved in `transcript[]` and **Retry Last Turn** re-sends it cleanly.
5. **Session End & Evaluation:** User clicks **End Session** (or hits 12 turns). Speech APIs stop immediately. Client sends `transcript[]` to `POST /api/evaluate`, receives the validated `CoachingReport`, and renders it with **Copy Report** and **Download Report** (`.md`).
