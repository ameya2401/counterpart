import type { TranscriptTurn } from "./types";

/**
 * TEMPORARY PHASE 1 MOCK CUSTOMER
 *
 * Kept strictly separate from server-side Gemini integration (Phase 2)
 * so the full browser voice loop, transcript, and state machine can be
 * tested without an API key.
 */

interface MockContext {
  askedDiscovery: boolean;
  mentionedRestoration: boolean;
  mentionedWaitingPeriod: boolean;
  mentionedCompetitorGap: boolean;
  proposedNextStep: boolean;
  addressedPriceValue: boolean;
}

const DISCOVERY_PATTERNS = [
  "why",
  "what",
  "quote",
  "compare",
  "matter",
  "concern",
  "looking for",
  "important",
  "family",
  "check",
  "include",
  "cover",
];

const RESTORATION_PATTERNS = ["restoration", "restore", "exhaust", "refill"];
const WAITING_PERIOD_PATTERNS = ["wait", "waiting", "24", "month", "continuity", "reset"];
const COMPETITOR_PATTERNS = ["competitor", "other quote", "other policy", "cheaper", "fine print", "equivalent", "terms", "exclusions", "compare"];
const NEXT_STEP_PATTERNS = ["next step", "send", "compare together", "review", "callback", "call back", "summary", "email", "check the quote", "side by side"];
const WEAK_PITCH_PATTERNS = ["best policy", "trust me", "just renew", "discount", "only option", "everyone switches back"];

function analyzeRepMessage(message: string): MockContext {
  const normalized = message.toLowerCase();
  const hasQuestion = normalized.includes("?");

  return {
    askedDiscovery:
      hasQuestion || DISCOVERY_PATTERNS.some((pattern) => normalized.includes(pattern)),
    mentionedRestoration: RESTORATION_PATTERNS.some((p) => normalized.includes(p)),
    mentionedWaitingPeriod: WAITING_PERIOD_PATTERNS.some((p) => normalized.includes(p)),
    mentionedCompetitorGap: COMPETITOR_PATTERNS.some((p) => normalized.includes(p)),
    proposedNextStep: NEXT_STEP_PATTERNS.some((p) => normalized.includes(p)),
    addressedPriceValue:
      normalized.includes("18,400") ||
      normalized.includes("18400") ||
      normalized.includes("10 lakh") ||
      normalized.includes("value") ||
      normalized.includes("benefit"),
  };
}

function getPriorCustomerTexts(transcript: TranscriptTurn[]): string {
  return transcript
    .filter((turn) => turn.speaker === "customer")
    .map((turn) => turn.text.toLowerCase())
    .join(" ");
}

export async function getMockCustomerReply(
  transcript: TranscriptTurn[],
  latestRepMessage: string
): Promise<string> {
  // Brief simulated latency so the UI's "Processing" state is clearly observable.
  await new Promise((resolve) => setTimeout(resolve, 450));

  const repTurnsCount = transcript.filter(
    (turn) => turn.speaker === "representative"
  ).length;
  const ctx = analyzeRepMessage(latestRepMessage);
  const priorCustomer = getPriorCustomerTexts(transcript);
  const normalized = latestRepMessage.toLowerCase();

  // Challenge generic or pushy phrasing immediately.
  if (WEAK_PITCH_PATTERNS.some((p) => normalized.includes(p)) && !ctx.askedDiscovery) {
    return "That sounds like a standard sales line, to be honest. I am paying ₹18,400 out of pocket—tell me specifically what I lose if I move to the cheaper plan.";
  }

  // Turn 1: Still sceptical; only reveals partial context if asked a discovery question.
  if (repTurnsCount <= 1) {
    if (ctx.askedDiscovery) {
      return "The other quote is around ₹14,500 for ₹10 lakh, which is why it caught my eye. I only saw the headline number though—I have not gone through all their exclusions yet.";
    }
    return "Look, I appreciate you calling, but ₹18,400 is still a jump from what I was quoted elsewhere. Are you saying I am paying extra for something specific, or is it just higher pricing?";
  }

  // Reveal waiting period / continuity concern gradually when discovery or competitor comparison happens.
  if (
    (ctx.askedDiscovery || ctx.mentionedCompetitorGap) &&
    !priorCustomer.includes("waiting period") &&
    !ctx.mentionedWaitingPeriod
  ) {
    return "Fair point—I haven't checked their fine print line by line. My main concern is my parents are on this policy too, and I do not want a surprise waiting period or claim issue just to save a few thousand rupees.";
  }

  // Explain or probe restoration if mentioned, or challenge if not explained yet.
  if (ctx.mentionedRestoration && !priorCustomer.includes("restoration")) {
    return "Wait, explain how that restoration benefit actually works. If the ₹10 lakh gets used up once in a year, does it refill automatically for the next hospitalisation, or are there conditions?";
  }

  // Respond to waiting period explanation.
  if (ctx.mentionedWaitingPeriod && !priorCustomer.includes("24 months")) {
    return "Okay, keeping the 24-month waiting period continuity intact makes sense—we have already completed most of that time here. Still, how does that justify ₹18,400 overall?";
  }

  // If rep explained value clearly + proposed a concrete next step late in conversation.
  if (ctx.proposedNextStep && (ctx.mentionedWaitingPeriod || ctx.mentionedRestoration || ctx.mentionedCompetitorGap)) {
    return "Alright, that is reasonable. Send me the exact coverage summary so I can compare it side by side with the other quote, and let us reconnect tomorrow afternoon before the renewal date.";
  }

  if (ctx.proposedNextStep) {
    return "I can look at a summary, sure—just make sure it clearly lists the ₹10 lakh restoration rule and waiting periods so I am not guessing between the two policies.";
  }

  // If rep hasn't addressed restoration or waiting period yet by mid-call, push for concrete facts.
  if (!priorCustomer.includes("restoration") && !ctx.mentionedRestoration) {
    return "I still need something concrete beyond general reassurance. What happens in your policy if a major hospital bill uses up the ₹10 lakh cover mid-year?";
  }

  if (!priorCustomer.includes("next") && repTurnsCount >= 4) {
    return "Okay, I understand the coverage differences better now, though I still want to verify the competing brochure before paying ₹18,400 today. What do you suggest we do next?";
  }

  return "Hmm, I hear you, but I am still comparing value for money here. What exact benefit on my current ₹18,400 plan makes staying worth it over a cheaper quote?";
}
