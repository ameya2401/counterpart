import { NextResponse } from "next/server";
import {
  EVALUATION_RESPONSE_FORMAT,
  EvaluationValidationError,
  parseAndValidateCoachingReport,
} from "@/lib/evaluation";
import { GeminiServiceError, runModelInteraction } from "@/lib/gemini";
import {
  buildEvaluationInputPrompt,
  buildEvaluationSystemPrompt,
} from "@/lib/prompts";
import {
  getServerCustomerPersona,
  MAX_REPRESENTATIVE_TURNS,
} from "@/lib/scenario";
import type { ConversationHistoryItem } from "@/lib/types";

const MAX_TRANSCRIPT_ITEMS = MAX_REPRESENTATIVE_TURNS * 2 + 6;
const MAX_TURN_LENGTH = 2000;

function sanitizeTranscript(raw: unknown): ConversationHistoryItem[] | null {
  if (!Array.isArray(raw)) return null;

  const items: ConversationHistoryItem[] = [];
  for (const entry of raw) {
    if (typeof entry !== "object" || entry === null) return null;
    const speaker = (entry as { speaker?: unknown }).speaker;
    const text = (entry as { text?: unknown }).text;

    if (speaker !== "customer" && speaker !== "representative") return null;
    if (typeof text !== "string") return null;

    const trimmed = text.trim();
    if (trimmed.length > 0) {
      items.push({
        speaker,
        text: trimmed.slice(0, MAX_TURN_LENGTH),
      });
    }
  }

  return items.slice(0, MAX_TRANSCRIPT_ITEMS);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body.", code: "invalid_request" },
      { status: 400 }
    );
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json(
      { error: "Request body must be a JSON object.", code: "invalid_request" },
      { status: 400 }
    );
  }

  const { scenarioId, transcript } = body as {
    scenarioId?: unknown;
    transcript?: unknown;
  };

  if (typeof scenarioId !== "string" || !scenarioId.trim()) {
    return NextResponse.json(
      { error: "scenarioId is required.", code: "invalid_request" },
      { status: 400 }
    );
  }

  const persona = getServerCustomerPersona(scenarioId.trim());
  if (!persona) {
    return NextResponse.json(
      { error: "Unsupported scenarioId.", code: "invalid_request" },
      { status: 400 }
    );
  }

  const cleanTranscript = sanitizeTranscript(transcript);
  if (cleanTranscript === null || cleanTranscript.length === 0) {
    return NextResponse.json(
      {
        error: "A non-empty conversation transcript is required for evaluation.",
        code: "invalid_request",
      },
      { status: 400 }
    );
  }

  const hasRepTurn = cleanTranscript.some(
    (item) => item.speaker === "representative"
  );
  if (!hasRepTurn) {
    return NextResponse.json(
      {
        error:
          "At least one representative response is required before generating a coaching evaluation.",
        code: "invalid_request",
      },
      { status: 400 }
    );
  }

  try {
    const systemInstruction = buildEvaluationSystemPrompt(persona);
    const inputPrompt = buildEvaluationInputPrompt(
      cleanTranscript,
      persona.customerName
    );

    const rawJson = await runModelInteraction({
      systemInstruction,
      input: inputPrompt,
      maxOutputTokens: 1600,
      temperature: 0.2,
      thinkingLevel: "low",
      responseFormat: EVALUATION_RESPONSE_FORMAT,
    });

    const report = parseAndValidateCoachingReport(rawJson);
    return NextResponse.json({ report });
  } catch (err) {
    if (err instanceof EvaluationValidationError) {
      console.error("[/api/evaluate] Invalid evaluation JSON:", err.message);
      return NextResponse.json(
        {
          error:
            "Gemini returned an invalid evaluation format. Your transcript is preserved—please retry evaluation.",
          code: "invalid_evaluation_json",
        },
        { status: 502 }
      );
    }

    if (err instanceof GeminiServiceError) {
      console.error("[/api/evaluate] GeminiServiceError:", err.code, err.message);
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }

    console.error("[/api/evaluate] Unexpected error:", err);
    return NextResponse.json(
      { error: "Failed to evaluate conversation.", code: "upstream_error" },
      { status: 500 }
    );
  }
}
