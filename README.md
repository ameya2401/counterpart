# Counterpart

**Practice the difficult conversation before it happens.**

Counterpart is an AI-powered voice sales training prototype built for frontline insurance sales representatives. Instead of practicing high-stakes objection handling for the first time on a live customer call, representatives speak with **Neha**—a fictional, price-conscious policyholder considering switching to a cheaper competing quote—and receive a transcript-backed coaching report when the call ends.

---

## Why It Was Built

Frontline insurance sales reps frequently face renewal pushback where jumping straight into discounts or guessing coverage terms erodes customer trust. Counterpart simulates realistic, gradual-disclosure objections in a focused voice workflow so reps can practice discovery, product accuracy, and next-step framing—and review concrete evidence-based coaching feedback with a trainer.

---

## Technology Stack

- **Framework:** Next.js `16.5.2` (App Router, TypeScript)
- **UI & Typography:** React `19.3.1`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), Geist Sans & Geist Mono (`next/font/google`)
- **AI SDK & API:** `@google/genai` (`^3.10.0`) using the server-side Interactions API (`ai.interactions.create`)
- **Voice Input:** Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`, default `en-IN`)
- **Voice Output:** Browser Speech Synthesis API (`window.speechSynthesis`)
- **Deployment Target:** Vercel (no database, no auth, no paid voice APIs)

---

## Folder Structure

```text
counterpart/
├── AGENTS.md                         # Project coding rules & architecture boundaries
├── DESIGN-vercel.md                  # Preserved visual reference tokens
├── README.md
├── .env.example
├── .gitignore
├── .agents/skills/voice-agent-debugging/SKILL.md
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DEBUG_PLAYBOOK.md
│   ├── DECISIONS.md
│   ├── DEMO_SCRIPT.md
│   ├── DESIGN_SYSTEM.md
│   ├── FAILURE_LOG.md
│   ├── IMPLEMENTATION_PLAN.md
│   ├── PRIVACY.md
│   ├── PRODUCT_SPEC.md
│   ├── PROJECT_CONTEXT.md
│   └── TEST_PLAN.md
├── app/
│   ├── api/
│   │   ├── customer-turn/route.ts    # Server-side Gemini roleplay turn handler
│   │   └── evaluate/route.ts         # Server-side Gemini JSON coaching evaluation
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── session-report.tsx            # Scored report, evidence quotes, Copy/Download
│   ├── status-indicator.tsx          # Turn-based state & turn counter
│   ├── transcript.tsx                # Live & preserved conversation transcript
│   └── voice-session.tsx             # Session state machine, Web Speech & fallback
├── lib/
│   ├── evaluation.ts                 # Evaluation JSON schema & runtime validator
│   ├── gemini.ts                     # Server-only @google/genai Interactions wrapper
│   ├── prompts.ts                    # Roleplay & evaluation prompt builders
│   ├── scenario.ts                   # Fictional scenario & server customer persona
│   ├── speech.ts                     # Isolated Web Speech recognition & synthesis
│   └── types.ts                      # Shared TypeScript interfaces
└── public/
```

---

## Local Installation & Environment Setup

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/ameya2401/counterpart.git
   cd counterpart
   npm install
   ```

2. Create your local environment file from the template:

   ```bash
   cp .env.example .env.local
   ```

3. Set your server-side Gemini configuration in `.env.local`:

   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-3.1-flash-lite
   ```

   > **Model note:** `.env.example` documents `GEMINI_MODEL=gemini-4-hydrogen` as the baseline default, which timed out on live `ai.interactions.create` calls against our test key (`APIConnectionTimeoutError`). Setting `GEMINI_MODEL=gemini-3.1-flash-lite` (or another active model returned by `ai.models.list()`) resolves the timeout without code changes.

---

## Running Locally

```bash
# Start development server
npm run dev
```

Open `http://localhost:3000` in **Chrome desktop**.

Verification commands:

```bash
# Lint check
npm run lint

# Production build & type check
npm run build

# Serve production build locally
npm run start
```

---

## Deploying to Vercel

1. Push the repository to GitHub (confirm `.env.local` is never committed—only `.env.example`).
2. Import the repository into Vercel as a Next.js project.
3. In Vercel **Project Settings -> Environment Variables**, add for **Production** and **Preview**:
   - `GEMINI_API_KEY` = your Google Gemini API key (server-only, never `NEXT_PUBLIC_`)
   - `GEMINI_MODEL` = `gemini-3.1-flash-lite` (or your verified active model ID)
4. Trigger a deployment and open the resulting `https://` URL in Chrome desktop (HTTPS is required by Chrome for microphone permissions).

---

## Known Limitations

- **Chrome Desktop optimised:** Native `SpeechRecognition` / `webkitSpeechRecognition` is supported primarily in Chrome/Chromium desktop. Unsupported browsers (Firefox, Safari) and blocked-microphone sessions automatically use the clearly labeled **Text Input Fallback**.
- **Turn-based (not full-duplex):** There is no barge-in interruption; the microphone intentionally pauses while Neha speaks and resumes on `speechSynthesis` `onend` to prevent echo loops.
- **No persistence:** Transcripts and coaching reports remain in browser memory only and reset on reload unless copied or downloaded as Markdown (`.md`).
- **Single fictional scenario:** Built around one family health policy renewal scenario using strictly fictional figures (not real insurance advice).
