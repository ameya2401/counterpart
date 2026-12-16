# Privacy & Data Handling

## 1. Audio Data

- Counterpart **does not record, store, or transmit raw audio files** to its own backend or any database.
- Voice capture relies entirely on the user's local browser (`SpeechRecognition` / `webkitSpeechRecognition`).
- **Browser speech service notice:** Depending on the browser vendor (for example, Google Chrome), the browser's native Web Speech API may stream microphone audio to the browser vendor's remote speech recognition service to produce text transcripts.

## 2. Conversation Text & Evaluation Data

- Finalized conversation transcripts (text only) are held in browser memory during the active session.
- Text turns are sent over HTTPS/localhost to Next.js server API routes (`/api/customer-turn` and `/api/evaluate`), which forward the text and system instructions to the Google Gemini API using the server-side `GEMINI_API_KEY` (with `store: false` on `ai.interactions.create`).
- Once the browser tab is closed or refreshed, the in-memory transcript and report are cleared unless the user explicitly copies or downloads the report locally.

## 3. Strictly Fictional Practice Data

- All scenario details—including customer name (**Neha**), policy figures (₹10 lakh sum insured, ₹18,400 annual premium, 1 restoration/year, 24-month selected-condition waiting period), and competing quote context—are entirely fictional.
- **Users must NOT enter real customer names, phone numbers, policy numbers, health information, or real insurer quotes** into Counterpart during practice sessions.

## 4. API Key & Log Hygiene

- `GEMINI_API_KEY` is stored strictly in server-side environment variables (`.env.local` locally, Vercel Environment Variables in deployment) and excluded from Git via `.gitignore`.
- `.env.example` contains placeholders only.
- It is never exposed via `NEXT_PUBLIC_` variables, client components, browser network responses, or console logs.
