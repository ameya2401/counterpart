# Project Context

## Why Counterpart Exists

Frontline sales representatives regularly face high-stakes objection calls where a customer threatens to leave for a cheaper alternative. In practice, new or transitioning reps often get their first exposure to these difficult conversations on live customer calls—where hesitation, guessing product terms, or immediately matching price discounts loses trust and margin.

Counterpart exists to let representatives **practice the difficult conversation before it happens**, using a realistic voice simulation and structured post-call coaching.

## The Problem Being Addressed

1. **Passive training doesn't transfer to live calls:** Reading scripts or watching recorded calls does not build the verbal reflexes needed when a sceptical customer pushes back on price.
2. **Manager roleplay is hard to scale:** Live mock calls require a trainer or peer to stay in character consistently and take detailed notes for feedback.
3. **Unstructured feedback lacks evidence:** Generic feedback ("be more empathetic") is far less actionable than quoting exact moments from the transcript alongside specific coaching categories.

## Target Users

- **Primary user:** Frontline insurance sales representatives preparing for policy renewal and retention conversations.
- **Secondary reviewer:** Sales trainers or hiring/enablement leads reviewing the generated coaching report with the representative.

## The Real-World Scenario

This prototype focuses on a single, realistic retention scenario inspired by frontline insurance sales workflows:

- **Customer:** Neha (fictional persona).
- **Context:** Neha holds a family health insurance policy up for renewal (₹10 lakh sum insured, ₹18,400 annual premium) and has received a lower competing quote.
- **Tension:** She feels her current renewal premium is becoming expensive, is initially sceptical and slightly impatient, and is considering switching—yet she does not know whether the competitor's quote offers equivalent coverage, and she quietly values continuity and knowing what she is paying for.
- **Representative's job:**
  1. Uncover why Neha is considering switching.
  2. Ask discovery questions to surface concerns beyond price (gradual disclosure—Neha does not volunteer everything upfront).
  3. Handle price and value objections calmly without making unverified claims about the competitor.
  4. Accurately explain the fictional policy's features (₹10 lakh sum insured, ₹18,400 annual premium, one restoration benefit per year after base sum insured is exhausted, 24-month waiting period for selected conditions).
  5. Propose a clear, reasonable next step.

All product figures and customer details are 100% fictional. No real insurer names, real customer PII, or real insurance advice are used.

## Expected User Journey

1. Representative opens Counterpart on Chrome desktop.
2. Representative reviews the scenario brief and fictional product reference card.
3. Representative clicks **Start Session** and grants microphone permission if prompted.
4. Neha delivers an opening objection aloud.
5. Representative responds via microphone (or text fallback if speech recognition is unavailable).
6. Browser transcribes speech to text and sends the turn to `/api/customer-turn`.
7. Gemini generates Neha's next in-character reply; the browser speaks it aloud and resumes listening once playback ends.
8. Representative ends the session when the conversation reaches a conclusion.
9. Counterpart sends the transcript to `/api/evaluate` and displays a structured coaching report with scores, transcript evidence, strengths, improvement areas, and one concrete practice action.
10. Representative copies or downloads the report for self-review or trainer discussion.

## Why a Voice Interface Is Appropriate

- Real sales objections happen under conversational pacing, not as text essays.
- Speaking aloud forces the representative to think on their feet, keep explanations concise, and practice tone and sequencing.
- Turn-based browser speech recognition and speech synthesis deliver zero-cost voice interaction directly in Chrome without external telephony or paid voice APIs.

## What This Prototype Deliberately Does Not Solve

To keep scope focused on a clean, reliable 4–6 hour prototype, Counterpart intentionally excludes:
- Full-duplex audio streaming, barge-in interruption, or sub-200ms telephony latency.
- Multi-scenario authoring CMS, admin portals, or custom rubric builders.
- Persistent databases, user accounts, login flows, or team analytics dashboards.
- Paid third-party STT/TTS providers (Deepgram, ElevenLabs, Twilio, etc.).
- Cross-browser voice parity (Chrome desktop is the primary target; other browsers rely on text fallback).
