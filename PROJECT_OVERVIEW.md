# Counterpart — Complete Project Reference

> **Practice the difficult conversation before it happens.**

Counterpart is an AI voice sales training prototype built for frontline health insurance representatives. Trainees practice realistic customer objection and retention calls against an AI customer using turn-based browser voice (with a text input fallback) and receive a structured, evidence-grounded post-call coaching report.

---

## 1. Tech Stack & Configuration

Verified from [`package.json`](package.json) and [`next.config.ts`](next.config.ts):

| Layer | Technology | Version / Notes |
| --- | --- | --- |
| Framework | Next.js (App Router, Turbopack) | `16.5.2` (`cacheComponents: true`, `partialPrefetching: true`, `poweredByHeader: false`, `reactStrictMode: true`) |
| UI & Styling | React + Tailwind CSS | React `19.3.1`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), `Geist` & `Geist_Mono` fonts |
| Language | TypeScript | `^5` |
| AI SDK & Model | `@google/genai` (Interactions API) | `^3.10.0`, default model `gemini-4-hydrogen` (`GEMINI_MODEL` env var) |
| Voice Input (STT) | Browser Web Speech API | `SpeechRecognition` / `webkitSpeechRecognition` (`en-IN`, `continuous: false`) |
| Voice Output (TTS) | Browser Speech Synthesis API | `window.speechSynthesis` (`SpeechSynthesisUtterance`) |
| Persistence | None (in-memory React state) | Transcripts & reports live in browser memory; exportable from UI |
| Target Browser & Host | Chrome Desktop · Vercel | Text fallback available when speech recognition is unsupported |

---

## 2. Folder & File Structure

```text
counterpart/
├── AGENTS.md                        # Project rules, coding conventions, & security boundaries
├── DESIGN-vercel.md                 # Design specification (preserved untouched)
├── PROJECT_OVERVIEW.md              # This complete project reference
├── README.md                        # Quickstart documentation
├── .env.example                     # Environment variable template
├── next.config.ts                   # Next.js + Turbopack configuration
├── package.json                     # Dependencies and npm scripts
├── app/
│   ├── globals.css                  # Tailwind CSS entry & theme styling
│   ├── layout.tsx                   # Root layout, Geist Sans/Mono fonts, metadata
│   ├── page.tsx                     # Home page rendering header + PracticeWorkspace
│   └── api/
│       ├── customer-turn/route.ts   # POST endpoint for AI customer responses
│       └── evaluate/route.ts        # POST endpoint for post-call coaching evaluation
├── components/
│   ├── practice-workspace.tsx       # Scenario selector, brief, product card, & VoiceSession host
│   ├── voice-session.tsx            # Turn-based voice/text session state machine
│   ├── status-indicator.tsx         # Live session state badge & turn counter
│   ├── transcript.tsx               # Scrollable live transcript + interim speech display
│   └── session-report.tsx           # Post-call coaching report, scores, & export actions
├── lib/
│   ├── types.ts                     # Shared TypeScript interfaces & types
│   ├── scenario.ts                  # Customer scenarios, policy reference cards, & server personas
│   ├── prompts.ts                   # System/input prompt builders for roleplay & evaluation
│   ├── gemini.ts                    # Server-only @google/genai Interactions API wrapper
│   ├── evaluation.ts                # JSON schema & strict validator for CoachingReport
│   └── speech.ts                    # Web Speech API (STT/TTS) abstraction & text normalization
└── docs/                            # Product spec, architecture, design system, test plan, logs
```

---

## 3. Architecture & End-to-End Flow

### Turn-Based Conversation Loop
1. **Start Session** ([`components/voice-session.tsx`](components/voice-session.tsx)):
   - Requests microphone permission upfront via `ensureMicrophonePermission()` (`getUserMedia({ audio: true })` then immediately stops tracks).
   - Loads the selected scenario's `openingStatement` into the transcript and speaks it via `speakCustomerResponse()`.
   - If speech recognition is unavailable or permission is denied, automatically falls back to text input without blocking the session.
2. **Customer Speaks → Mic Pauses (`status: "speaking"`)**:
   - `startRecognitionTurn()` blocks starting while `window.speechSynthesis.speaking` is true.
   - `VoiceSession` aborts any active recognition handle before speaking to prevent microphone echo/feedback.
   - When `SpeechSynthesisUtterance.onend` fires, the app transitions to `"listening"` and starts `SpeechRecognition`.
3. **Representative Speaks (`status: "listening"`)**:
   - Live interim words render in [`components/transcript.tsx`](components/transcript.tsx).
   - When a final result settles (or recognition ends with accumulated text), `VoiceSession` submits the turn to `POST /api/customer-turn`.
4. **AI Response (`status: "processing"`)**:
   - [`app/api/customer-turn/route.ts`](app/api/customer-turn/route.ts) validates `scenarioId`, `currentStatement`, and `history`.
   - Calls `runModelInteraction()` in [`lib/gemini.ts`](lib/gemini.ts) with `thinkingLevel: "minimal"` and `maxOutputTokens: 160`.
   - Appends the customer reply to the transcript and speaks it aloud.
   - Automatically ends the call and triggers evaluation once `maxRepresentativeTurns` (`12`) is reached, or whenever the user clicks **End Session**.
5. **Post-Call Evaluation (`status: "evaluating"` → `"ended"`)**:
   - [`app/api/evaluate/route.ts`](app/api/evaluate/route.ts) sends the full transcript and ground-truth `persona` facts to Gemini with `thinkingLevel: "low"`, `temperature: 0.2`, and `EVALUATION_RESPONSE_FORMAT` JSON schema.
   - [`lib/evaluation.ts`](lib/evaluation.ts) parses and validates all 5 criteria (`0–5` integers), computes `totalScore` (`/25`) and `overallPercentage` (`0–100%`), and returns `CoachingReport` to [`components/session-report.tsx`](components/session-report.tsx).

---

## 4. Customer Scenarios ([`lib/scenario.ts`](lib/scenario.ts))

All scenarios use strictly fictional insurance data (no real insurer names or PII) and share `MAX_REPRESENTATIVE_TURNS = 12` and `DEFAULT_RECOGNITION_LANG = "en-IN"`.

| Scenario ID | Title | Customer | Gender | Core Situation & Hidden Context |
| --- | --- | --- | --- | --- |
| `family-health-renewal-neha` | Family Health Policy Renewal Objection | **Neha** | `female` | Received ₹18,400 renewal on ₹10 lakh cover vs. ~₹14,500 competitor quote. Hidden: parents are covered, so waiting-period continuity matters; hasn't checked competitor sub-limits/exclusions. |
| `claim-deduction-doubt-rohan` | Partial Claim Deduction & Renewal Doubt | **Rohan** | `male` | Frustrated by out-of-pocket hospital deduction on ₹15 lakh policy (₹22,600/yr). Hidden: chose a ₹24,000/day suite above the 1% (₹15,000/day) room-rent cap, forgot 10% voluntary co-pay, and father has a planned knee procedure next year. |
| `coverage-downgrade-ananya` | Coverage Downgrade Request | **Ananya** | `female` | Wants to drop ₹10 lakh (₹16,200/yr) to ₹5 lakh (₹10,200/yr) after 3 claim-free years. Hidden: planning to start a family in 12–18 months; already built 30% NCB (₹3 lakh extra) and completed the 24-month waiting period. |
| `employer-cover-vs-personal-vikram` | Employer Cover vs. Personal Policy | **Vikram** | `male` | Plans to cancel ₹10 lakh personal policy (₹14,800/yr) due to free ₹5 lakh corporate group cover. Hidden: may switch jobs within a year; spouse has mild thyroid management and they have served 28 of 36 pre-existing waiting-period months. |

---

## 5. Voice Engine ([`lib/speech.ts`](lib/speech.ts))

- **Voice Warm-up**: `warmUpSpeechVoices()` is called on mount in `VoiceSession` so Chrome's asynchronous `window.speechSynthesis.getVoices()` list is populated before the first turn.
- **Gender-Matched Voice Selection (`pickPreferredVoice`)**:
  - **`female` scenarios (Neha, Ananya)**: Prioritizes `"jenny"` (local, then online), then `en-IN` female voices (`neerja`, `heera`, `lekha`, `veena`, `raveena`, `priya`, `swara`, `aditi`, `kajal`), then `en` female voices (`zira`, `aria`, `jenny`, `samantha`, `victoria`, `karen`).
  - **`male` scenarios (Rohan, Vikram)**: Prioritizes `en-IN` male voices (`ravi`, `prabhat`, `madhur`, `arjun`, `hemant`), then `en` male voices (`david`, `mark`, `guy`, `ryan`, `andrew`, `george`, `daniel`, `alex`), then non-female `en-IN` / `en` voices.
  - Sets `utterance.lang` to the chosen voice's `lang` so `en-US` voices (e.g., Jenny) are not overridden by `en-IN`.
- **Speaking Rate & TTS Normalization**:
  - Default `utterance.rate` is `1.3` (configurable via `SpeakOptions.rate`).
  - `normalizeTextForSpeech()` converts `₹18,400` / `₹10 lakh` → `"18,400 rupees"` / `"10 lakh rupees"`, em/en-dashes → `, `, `/year` or `/day` → `"per year"` / `"per day"`, and strips markdown punctuation without altering the displayed transcript.
- **STT Accuracy**:
  - `startRecognitionTurn()` rebuilds `finalFull` and `interimFull` across all `event.results[0..n-1]` on every `onresult` event so earlier words are not dropped if recognition ends before `isFinal`.
  - Maps browser recognition errors (`not-allowed`, `audio-capture`, `no-speech`, `network`, `aborted`) to clear user-facing notices.

---

## 6. Gemini Integration & Coaching Evaluation

### Server Client ([`lib/gemini.ts`](lib/gemini.ts))
- Uses `@google/genai` **Interactions API** (`ai.interactions.create(...)`) with `store: false`, `timeout: 20000`, `maxRetries: 1`.
- Caches the `GoogleGenAI` client instance per `GEMINI_API_KEY` (`getClient()`).
- Reads `GEMINI_API_KEY` (server-only) and `GEMINI_MODEL` (defaults to `gemini-4-hydrogen`).

### Prompts ([`lib/prompts.ts`](lib/prompts.ts))
- `buildCustomerSystemPrompt(persona)`: Enforces strict roleplay rules (1–3 short spoken sentences, gradual reveal of `hiddenInformation`, no invented policy terms or real insurer names).
- `buildCustomerConversationSteps()`: Strips the initial opening statement (anchored in `system_instruction`) and ensures strictly alternating `user_input` / `model_output` steps starting with `user_input`.
- `buildEvaluationSystemPrompt(persona)`: Anchors grading in `persona.policyFacts` and `persona.hiddenInformation` and requires verbatim `evidenceQuote`s from the transcript.

### Evaluation Schema ([`lib/evaluation.ts`](lib/evaluation.ts))
Validates 5 criteria scored `0–5` (total `/25`, percentage `0–100%`):
1. `discovery_and_questioning` — Discovery and questioning
2. `active_listening_and_empathy` — Active listening and empathy
3. `objection_handling` — Objection handling
4. `product_explanation_accuracy` — Product explanation accuracy
5. `establishing_next_step` — Establishing a next step

Plus `customerMainConcern`, `handledPriceObjection` (`handled` + `summary`), `wentWell`, `missed`, `specificImprovement`, `recommendedPracticeObjective`, and `coachingNote`.

---

## 7. Environment Variables & Commands

### Environment Variables (`.env.example`)
```env
GEMINI_API_KEY=
GEMINI_MODEL=gemini-4-hydrogen
```
- Never prefix `GEMINI_API_KEY` with `NEXT_PUBLIC_`.
- Never import `lib/gemini.ts` in `'use client'` files.

### Commands
```bash
npm install      # Install dependencies
npm run dev      # Start local dev server
npm run lint     # Run ESLint
npm run build    # Run production TypeScript + Next.js Turbopack build
npm run start    # Start production server
```
