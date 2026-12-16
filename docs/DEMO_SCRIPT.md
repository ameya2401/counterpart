# Demo Script (3 Minutes)

**Environment:** Chrome desktop, microphone permitted, speakers/headphones on, `.env.local` (or Vercel) configured.

---

## 0:00 – 0:35 | 1. The Problem
- Open Counterpart on the start screen.
- Explain briefly: *"Frontline insurance reps often handle their first renewal objection on a live call—and discounting too early or guessing coverage details costs trust. Counterpart lets a rep practice that difficult conversation aloud before it happens."*
- Point out the **Fictional Scenario** (Neha renewing her family health policy after receiving a cheaper quote) and the **Product Reference Card** (`₹10 lakh` sum insured, `₹18,400` annual premium, 1 restoration/year, 24-month selected-condition waiting period). Note that all figures are fictional and the prototype uses turn-based browser speech in Chrome desktop.

## 0:35 – 1:05 | 2. Starting the Conversation
- Click **Start Session**.
- Let Neha deliver her opening price objection aloud.
- Point out the live status indicator (`Neha speaking` -> automatically transitions to `Listening` once playback ends) and the clean monochrome transcript updating in real time.

## 1:05 – 2:00 | 3. Handling Customer Objections (2–3 Turns)
- **Turn 1 (Discovery before pitching):** Acknowledge Neha's concern about the ₹18,400 renewal and ask what the cheaper quote includes or why she is considering switching.
- Show how Neha stays realistic and sceptical, revealing gradually that she hasn't actually compared the fine print yet.
- **Turn 2 (Value & Accuracy):** Explain the ₹10 lakh cover, the once-per-year restoration benefit after base sum insured exhaustion, and the 24-month waiting period continuity without claiming anything unverified about the unknown competitor quote. Propose a concrete next step (reviewing coverage gaps side by side).

## 2:00 – 2:20 | 4. Ending the Conversation
- Click **End Session**.
- Show that speech capture and playback stop immediately and Counterpart evaluates the transcript via `/api/evaluate`.

## 2:20 – 3:00 | 5. Reviewing the Coaching Report
- Walk through the generated report:
  - Overall score and category breakdown (Needs Discovery, Objection Handling, Product Accuracy, Communication Clarity, Next Step).
  - Verbatim quotes pulled from the transcript as evidence.
  - What went well, what could improve, and the single recommended practice action.
- Click **Copy Report** or **Download Report** to show how a sales trainer can review it directly with the representative.

---

## Tester Reaction & Feedback

_Pending actual user/tester walkthrough. Do not populate until real feedback is observed._
