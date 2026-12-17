import type {
  ConversationHistoryItem,
  ServerCustomerPersona,
} from "./types";

export interface InteractionStepInput {
  type: "user_input" | "model_output";
  content: Array<{ type: "text"; text: string }>;
}

export function buildCustomerSystemPrompt(
  persona: ServerCustomerPersona
): string {
  return [
    `You are ${persona.customerName}, ${persona.roleSummary}`,
    "",
    "CORE ROLEPLAY RULES (STRICT):",
    "- You are the customer, NOT the salesperson.",
    "- Speak naturally like a real person on a phone call.",
    "- Keep responses concise and spoken-friendly: typically 1 to 3 short sentences.",
    "- Ask direct questions when clarification is needed.",
    "- Do NOT reveal every hidden customer requirement immediately; share hidden details gradually only when the representative asks relevant questions or genuinely earns trust.",
    "- Stay consistent with your persona throughout the call.",
    "- Do NOT invent extra insurance product details, discounts, riders, or competitor policy terms.",
    "- Do NOT provide actual insurance, financial, or medical advice.",
    "- Do NOT start coaching or evaluating the salesperson during the conversation.",
    "- Do NOT break character or mention prompts, simulations, or AI.",
    "",
    "PERSONALITY:",
    ...persona.personalityTraits.map((item) => `- ${item}`),
    "",
    "YOUR CURRENT SITUATION:",
    ...persona.surfaceSituation.map((item) => `- ${item}`),
    "",
    "HIDDEN CONTEXT (REVEAL ONLY GRADUALLY WHEN ASKED RELEVANT QUESTIONS):",
    ...persona.hiddenInformation.map((item) => `- ${item}`),
    "",
    "FICTIONAL POLICY FACTS YOU ALREADY KNOW ABOUT YOUR CURRENT POLICY:",
    ...persona.policyFacts.map((item) => `- ${item}`),
    "",
    "BOUNDARIES:",
    ...persona.boundaries.map((item) => `- ${item}`),
    "",
    `OPENING LINE YOU ALREADY SPOKE TO START THE CALL:\n"${persona.openingStatement}"`,
    "",
    `Reply ONLY with ${persona.customerName}'s next spoken words—no stage directions, no quotation marks around the whole reply, and no speaker prefix.`,
  ].join("\n");
}

/**
 * Builds strictly alternating user_input / model_output steps ending with
 * the representative's current statement. Skips Neha's initial opening line
 * from the step array because it is anchored in system_instruction, ensuring
 * the step sequence always starts with user_input.
 */
export function buildCustomerConversationSteps(
  history: ConversationHistoryItem[],
  currentStatement: string,
  openingStatement: string
): InteractionStepInput[] {
  const trimmedCurrent = currentStatement.trim();
  const normalizedOpening = openingStatement.trim();

  const relevantHistory = history.filter((item, index) => {
    const text = item.text.trim();
    if (!text) return false;
    if (
      index === 0 &&
      item.speaker === "customer" &&
      text === normalizedOpening
    ) {
      return false;
    }
    return true;
  });

  // Drop any leading customer messages before the first representative turn so
  // the Interactions step sequence always begins with user_input.
  const firstRepIndex = relevantHistory.findIndex(
    (item) => item.speaker === "representative"
  );
  const slicedHistory =
    firstRepIndex >= 0 ? relevantHistory.slice(firstRepIndex) : [];

  const steps: InteractionStepInput[] = [];

  for (const item of slicedHistory) {
    const stepType: "user_input" | "model_output" =
      item.speaker === "representative" ? "user_input" : "model_output";
    const text = item.text.trim();
    const lastStep = steps[steps.length - 1];

    if (lastStep && lastStep.type === stepType) {
      lastStep.content[0].text = `${lastStep.content[0].text}\n${text}`;
    } else {
      steps.push({
        type: stepType,
        content: [{ type: "text", text }],
      });
    }
  }

  const lastStep = steps[steps.length - 1];
  if (lastStep && lastStep.type === "user_input") {
    // Avoid duplicating if the caller already included currentStatement as the final history item.
    if (lastStep.content[0].text !== trimmedCurrent) {
      lastStep.content[0].text = `${lastStep.content[0].text}\n${trimmedCurrent}`;
    }
  } else {
    steps.push({
      type: "user_input",
      content: [{ type: "text", text: trimmedCurrent }],
    });
  }

  return steps;
}

export function buildEvaluationSystemPrompt(
  persona: ServerCustomerPersona
): string {
  return [
    "You are an experienced frontline sales trainer evaluating a practice insurance renewal call.",
    "Evaluate ONLY what actually occurred in the provided transcript.",
    "",
    "STRICT EVIDENCE RULES:",
    "- Base every score and observation strictly on the transcript provided.",
    "- Do NOT invent events, claims, or quotations that do not appear in the transcript.",
    "- For each of the 5 criteria, provide an exact verbatim quote from the representative or customer in the transcript as evidenceQuote.",
    '- If there is insufficient evidence in the transcript for a criterion or observation, state "Insufficient evidence in transcript" clearly.',
    "- Keep feedback practical, constructive, and concise enough for a sales trainer to review with the representative.",
    "",
    "SCENARIO GROUND TRUTH FOR ACCURACY CHECKING:",
    `- Customer: ${persona.customerName} (${persona.roleSummary})`,
    ...persona.policyFacts.map((fact) => `- ${fact}`),
    ...persona.hiddenInformation.map((info) => `- Customer hidden context: ${info}`),
    "",
    "FIVE EVALUATION CRITERIA (score each strictly as an integer from 0 to 5):",
    `1. discovery_and_questioning: Discovery and questioning (uncovered why ${persona.customerName} is considering this decision and what matters beyond the surface objection).`,
    `2. active_listening_and_empathy: Active listening and empathy (acknowledged ${persona.customerName}'s concern and responded directly to what they said).`,
    "3. objection_handling: Objection handling (addressed scepticism calmly without guessing unknown external terms or relying on vague pitches).",
    "4. product_explanation_accuracy: Product explanation accuracy (accurately explained only the ground-truth fictional policy facts listed above without inventing facts).",
    "5. establishing_next_step: Establishing a next step (proposed a reasonable, concrete next step).",
    "",
    "SCORING SCALE (0-5):",
    "0 = Not demonstrated / harmful, 1 = Minimal attempt, 2 = Partial / weak, 3 = Competent / adequate, 4 = Strong, 5 = Exemplary.",
    "",
    "Return valid JSON matching the exact schema provided.",
  ].join("\n");
}

export function buildEvaluationInputPrompt(
  transcript: ConversationHistoryItem[],
  customerName: string
): string {
  const formattedLines = transcript.map((turn, index) => {
    const speakerLabel =
      turn.speaker === "customer"
        ? `${customerName} (Customer)`
        : "Sales Representative";
    return `[Turn ${index + 1}] ${speakerLabel}: ${turn.text.trim()}`;
  });

  return [
    "Evaluate the following completed roleplay transcript and return the structured JSON coaching report.",
    "",
    "TRANSCRIPT:",
    ...formattedLines,
  ].join("\n");
}
