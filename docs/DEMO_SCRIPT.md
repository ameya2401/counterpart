# Demo Script (3 Minutes)

**Environment:** Chrome desktop, microphone permitted, speakers/headphones on, `.env.local` (or Vercel) configured with `GEMINI_API_KEY` and an active `GEMINI_MODEL` (e.g. `gemini-3.1-flash-lite`).

---

## 0:00 – 0:35 | 1. The Problem
- Open Counterpart on the start screen.
- Explain briefly: *"Frontline insurance reps often handle their first renewal objection on a live call—and discounting too early or guessing coverage details costs trust. Counterpart lets a rep practice that difficult conversation aloud before it happens."*
- Point out the **Scenario Brief** (Neha renewing her family health policy after receiving a cheaper quote) and the **Product Reference Card** (`₹10 lakh` sum insured, `₹18,400` annual premium, `1 restoration / policy year`, `24 months` selected-condition waiting period). Note that all figures are fictional and the prototype uses turn-based browser speech in Chrome desktop.

## 0:35 – 1:05 | 2. Starting the Conversation
- Click **Start Voice Session** and allow microphone access if prompted.
- Let Neha deliver her opening price objection aloud.
- Point out the live status indicator (`Speaking` -> automatically transitions to `Listening` on `onend`) and the clean monochrome transcript updating in real time.

## 1:05 – 2:00 | 3. Handling Customer Objections (2–4 Turns)
- **Turn 1 (Discovery before pitching):** Acknowledge Neha's concern about the ₹18,400 renewal and ask what the competing quote actually covers.
- Show how Neha stays realistic and sceptical, revealing gradually that she only saw the ₹14,500 headline number and hasn't checked exclusions—and later revealing her parents are on the policy.
- **Turn 2 (Value & Accuracy):** Explain the ₹10 lakh cover, once-per-year restoration after base exhaustion, and 24-month waiting period continuity without assuming anything about the unknown competitor quote. Propose a concrete next step (comparing both policies side by side tomorrow).

## 2:00 – 2:20 | 4. Ending the Conversation
- Click **End Session**.
- Show that speech recognition and speech synthesis stop immediately and Counterpart enters `Evaluating` via `POST /api/evaluate`.

## 2:20 – 3:00 | 5. Reviewing the Coaching Report
- Walk through the generated **Post-Call Coaching Report**:
  - Overall percentage & total out of 25, customer main concern, and price objection assessment.
  - Five scored criteria (`0–5`): *Discovery and questioning*, *Active listening and empathy*, *Objection handling*, *Product explanation accuracy*, and *Establishing a next step*, each backed by a verbatim transcript quote.
  - *What Went Well*, *Missed Opportunities*, *One Specific Improvement*, *Recommended Practice Objective*, and *Coaching Note*.
- Click **Copy Report** and **Download Report** (`.md`) to show how a sales trainer can review it directly with the representative.

---

## Tester Reaction & Feedback

_Pending actual user/tester walkthrough. Do not populate until real feedback is observed._
