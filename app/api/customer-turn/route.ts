import { NextResponse } from "next/server";
import { GeminiServiceError, runModelInteraction } from "@/lib/gemini";
import {
  buildCustomerConversationSteps,
  buildCustomerSystemPrompt,
} from "@/lib/prompts";
import {
  getServerCustomerPersona,
  MAX_REPRESENTATIVE_TURNS,
} from "@/lib/scenario";
import type { ConversationHistoryItem } from "@/lib/types";

const MAX_HISTORY_ITEMS = MAX_REPRESENTATIVE_TURNS * 2 + 4;
const MAX_STATEMENT_LENGTH = 2000;

function sanitizeHistory(raw: unknown): ConversationHistoryItem[] | null {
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
        text: trimmed.slice(0, MAX_STATEMENT_LENGTH),
      });
    }
  }

  return items.slice(-MAX_HISTORY_ITEMS);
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

  const { scenarioId, currentStatement, history } = body as {
    scenarioId?: unknown;
    currentStatement?: unknown;
    history?: unknown;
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

  if (typeof currentStatement !== "string" || !currentStatement.trim()) {
    return NextResponse.json(
      {
        error: "currentStatement must be a non-empty string.",
        code: "invalid_request",
      },
      { status: 400 }
    );
  }

  const cleanHistory =
    history === undefined ? [] : sanitizeHistory(history);
  if (cleanHistory === null) {
    return NextResponse.json(
      { error: "Invalid history array.", code: "invalid_request" },
      { status: 400 }
    );
  }

  const trimmedStatement = currentStatement.trim().slice(0, MAX_STATEMENT_LENGTH);

  try {
    const systemInstruction = buildCustomerSystemPrompt(persona);
    const steps = buildCustomerConversationSteps(
      cleanHistory,
      trimmedStatement,
      persona.openingStatement
    );

    const reply = await runModelInteraction({
      systemInstruction,
      input: steps,
      maxOutputTokens: 160,
      temperature: 0.65,
      thinkingLevel: "minimal",
    });

    return NextResponse.json({ reply });
  } catch (err) {
    if (err instanceof GeminiServiceError) {
      console.error("[/api/customer-turn] GeminiServiceError:", err.code, err.message);
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }

    console.error("[/api/customer-turn] Unexpected error:", err);
    return NextResponse.json(
      { error: "Failed to process customer turn.", code: "upstream_error" },
      { status: 500 }
    );
  }
}
