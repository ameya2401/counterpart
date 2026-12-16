# Counterpart

**Practice the difficult conversation before it happens.**

Counterpart is an AI voice sales training prototype built with Next.js (App Router), TypeScript, Tailwind CSS, the browser Web Speech API, and Google Gemini via the official `@google/genai` Interactions API.

## What It Does

Frontline insurance sales representatives practice a policy renewal conversation with **Neha**, an AI customer who has received a cheaper competing quote and is considering switching providers.

- **Turn-based voice roleplay:** Speak into your microphone, hear Neha respond aloud, and handle gradual objections.
- **Fictional product reference:** Keep key policy details visible during the call without using any real insurer or customer data.
- **Post-session coaching report:** End the session to receive a transcript-backed evaluation with category scores, evidence quotes, strengths, improvement areas, and a next practice action (copyable and downloadable).

> **Note:** This prototype is optimised for **Chrome desktop** using turn-based Web Speech API recognition and synthesis (not full-duplex barge-in). A text input fallback is included when speech recognition is unavailable.

## Tech Stack

- **Framework:** Next.js `16.5.2` (App Router, TypeScript)
- **Styling:** Tailwind CSS `4.3.3` + Geist Sans / Geist Mono
- **AI:** `@google/genai` (`^3.10.0`) Interactions API (`gemini-4-hydrogen` default via `GEMINI_MODEL`)
- **Voice:** Browser `SpeechRecognition` / `webkitSpeechRecognition` + `window.speechSynthesis`
- **Hosting:** Vercel (no database, no auth, no paid voice APIs)

## Getting Started

1. Copy the environment template and set your server-side Gemini API key:

   ```bash
   cp .env.example .env.local
   ```

   Edit `.env.local`:

   ```env
   GEMINI_API_KEY=your_api_key_here
   GEMINI_MODEL=gemini-4-hydrogen
   ```

2. Install dependencies and start the development server:

   ```bash
   npm install
   npm run dev
   ```

3. Open `http://localhost:3000` in **Chrome desktop**.

## Scripts

- `npm run dev` — Start the Next.js development server
- `npm run lint` — Run ESLint checks
- `npm run build` — Build the production bundle and verify TypeScript types
- `npm run start` — Serve the production build locally

## Documentation

Read `AGENTS.md` first before making changes. Full project documentation lives in `docs/`:

- `docs/PROJECT_CONTEXT.md` — Problem, user journey, and prototype boundaries
- `docs/PRODUCT_SPEC.md` — Functional requirements and acceptance criteria
- `docs/ARCHITECTURE.md` — System components, API routes, and data flow
- `docs/IMPLEMENTATION_PLAN.md` — Three-phase build checklist
- `docs/DESIGN_SYSTEM.md` — Visual direction and tokens (preserving `DESIGN-vercel.md`)
- `docs/TEST_PLAN.md` — Manual test cases
- `docs/DEBUG_PLAYBOOK.md` — Troubleshooting guide
- `docs/FAILURE_LOG.md` — Honest record of tests and issues
- `docs/DECISIONS.md` — Architectural trade-offs
- `docs/PRIVACY.md` — Data handling and privacy boundaries
- `docs/DEMO_SCRIPT.md` — Three-minute demo walkthrough
