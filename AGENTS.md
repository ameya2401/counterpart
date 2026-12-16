# AGENTS.md — Counterpart Project Instructions

> **MANDATORY:** Read this file completely before modifying any file in this repository. Keep this file as the single source of truth for project-level coding rules, architecture boundaries, and verification workflows.

## 1. Product Purpose

**Counterpart** — *Practice the difficult conversation before it happens.*

Counterpart is a focused AI voice sales training prototype built for frontline insurance sales representatives. The user practices a fictional family health insurance policy renewal call against an AI customer (**Neha**) who has received a cheaper competing quote, handles objections using a fictional product reference card, and receives a structured post-call coaching report.

This is a lean 4–6 hour prototype (not a production SaaS platform). Prefer simple, readable code over abstractions and unnecessary dependencies.

---

## 2. Technical Stack

Verified installed packages (`package.json`):
- **Framework:** Next.js `16.5.2` (App Router, TypeScript)
- **UI:** React `19.3.1`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`)
- **AI SDK:** `@google/genai` (`^3.10.0`) using the **Interactions API** (`ai.interactions.create(...)`)
- **Default Gemini Model:** `gemini-4-hydrogen` (configured via `GEMINI_MODEL` env var)
- **Voice Input:** Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`)
- **Voice Output:** Browser Speech Synthesis API (`window.speechSynthesis`)
- **Deployment Target:** Vercel
- **Target Browser:** Chrome Desktop (turn-based voice; text fallback when speech recognition is unavailable)

Strictly excluded (do **NOT** add):
- Paid voice/TTS/STT APIs or external telephony
- Databases, ORMs, Supabase, Firebase, or local persistence backends
- Authentication or user accounts
- Extra third-party UI/state libraries when React state + Tailwind suffice

---

## 3. Architecture Overview

1. **Client UI (`app/page.tsx`, `components/*`):**
   - Renders the scenario brief, fictional product reference card, voice session controls, live transcript, status indicator, text fallback input, and final coaching report.
   - Keeps transcript and coaching report in React browser memory only.
2. **Browser Speech Layer (`lib/speech.ts`):**
   - Isolates Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) and `window.speechSynthesis` from React UI components.
   - Implements strict turn-based flow: AI speaks -> `onend` -> microphone resumes listening. Never listens while AI is speaking.
3. **Server API Routes (`app/api/*`):**
   - `POST /api/customer-turn`: Sends conversation history + system prompt to Gemini Interactions API; returns Neha's next spoken response.
   - `POST /api/evaluate`: Sends full transcript + evaluation prompt to Gemini Interactions API (`response_format` JSON schema); returns validated coaching report.
4. **Domain & Prompts (`lib/scenario.ts`, `lib/prompts.ts`, `lib/evaluation.ts`, `lib/types.ts`, `lib/gemini.ts`):**
   - Scenario data lives strictly in `lib/scenario.ts`.
   - AI instructions live strictly in `lib/prompts.ts`.
   - Shared TypeScript interfaces live strictly in `lib/types.ts`.
   - `@google/genai` client and `Interactions` wrapper live strictly in `lib/gemini.ts` (server-only).

---

## 4. Folder Structure

```text
counterpart/
├── AGENTS.md
├── DESIGN-vercel.md                  # Existing design specification — DO NOT OVERWRITE
├── README.md
├── .env.example
├── .gitignore
├── .agents/skills/voice-agent-debugging/SKILL.md
├── docs/
│   ├── PROJECT_CONTEXT.md
│   ├── PRODUCT_SPEC.md
│   ├── ARCHITECTURE.md
│   ├── IMPLEMENTATION_PLAN.md
│   ├── DESIGN_SYSTEM.md
│   ├── TEST_PLAN.md
│   ├── DEBUG_PLAYBOOK.md
│   ├── FAILURE_LOG.md
│   ├── DECISIONS.md
│   ├── PRIVACY.md
│   └── DEMO_SCRIPT.md
├── app/
│   ├── api/
│   │   ├── customer-turn/route.ts
│   │   └── evaluate/route.ts
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── voice-session.tsx
│   ├── transcript.tsx
│   ├── session-report.tsx
│   └── status-indicator.tsx
├── lib/
│   ├── gemini.ts
│   ├── prompts.ts
│   ├── scenario.ts
│   ├── speech.ts
│   ├── evaluation.ts
│   └── types.ts
└── public/
```

---

## 5. Coding Conventions & Rules

1. **Simplicity first:** Write clean, readable TypeScript with shallow nesting and small single-purpose functions. Avoid over-engineering.
2. **Separation of concerns:**
   - Prompts in `lib/prompts.ts`.
   - Scenario constants in `lib/scenario.ts`.
   - Types in `lib/types.ts`.
   - Speech API logic in `lib/speech.ts` (never embedded directly inside JSX handlers).
   - Gemini client logic in `lib/gemini.ts` (server-side only).
3. **Honest error handling:**
   - Never fabricate AI responses or evaluation scores when an API call fails.
   - Never silently discard the transcript if `/api/customer-turn` or `/api/evaluate` fails.
   - Guard against empty speech transcripts, microphone permission denial, and missing browser support (provide text input fallback).
4. **Design fidelity:**
   - Preserve `DESIGN-vercel.md` untouched. Follow `docs/DESIGN_SYSTEM.md` (Geist Sans + Geist Mono, `#fafafa` canvas, `#ffffff` elevated cards, `#171717` ink, `1px solid #ebebeb` hairlines, 6px radius app buttons).
   - No purple AI gradients, glowing buttons, stock photos, marketing hero fluff, or fake analytics.
5. **Fictional data only:** Never include real insurer names, real customer PII, or real financial/medical advice.
6. **Documentation discipline:**
   - Update `docs/IMPLEMENTATION_PLAN.md` checkboxes as tasks complete.
   - Record real observed issues and fixes in `docs/FAILURE_LOG.md` — never fabricate test results or user feedback.
   - Check `.agents/skills/voice-agent-debugging/SKILL.md` when diagnosing voice/API issues.

---

## 6. API Security Requirements

- `GEMINI_API_KEY` must **only** be read in server-side modules (`lib/gemini.ts` and `app/api/*/route.ts`).
- **Never** prefix `GEMINI_API_KEY` with `NEXT_PUBLIC_`.
- **Never** import `lib/gemini.ts` into any `'use client'` file.
- Read model name from `process.env.GEMINI_MODEL || "gemini-4-hydrogen"` so model changes require no code edits.
- Validate request bodies in all API routes before calling Gemini.
- Exclude `.env` and `.env.local` via `.gitignore`; commit only `.env.example`.

---

## 7. Important Implementation Decisions

- **SDK Usage (`@google/genai` `^3.10.0`):** Use the Interactions API (`ai.interactions.create({ model, input, system_instruction, ... })`). Verify exact parameter/response types in `node_modules/@google/genai/dist/genai.d.ts` before modifying calls.
- **Turn-based voice:** Not full-duplex or barge-in. Always wait for `speechSynthesis` `onend` before starting `SpeechRecognition` to prevent microphone feedback loops.
- **No persistence:** Transcripts and reports live in browser memory; reports can be copied to clipboard and downloaded as Markdown/text/JSON.
- **Chrome Desktop target:** Clearly communicate this scope in the UI and documentation, while supporting text fallback on unsupported browsers.

---

## 8. How to Run & Test

```bash
# 1. Configure environment variables
cp .env.example .env.local
# Add your GEMINI_API_KEY to .env.local

# 2. Install dependencies
npm install

# 3. Start local development server
npm run dev

# 4. Run static checks before finishing any phase
npm run lint
npm run build
```

For manual voice and end-to-end verification, follow `docs/TEST_PLAN.md` and log actual results in `docs/FAILURE_LOG.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
