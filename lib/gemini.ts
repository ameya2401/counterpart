import { GoogleGenAI, type Interactions } from "@google/genai";

export const DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen";

export type GeminiErrorCode =
  | "missing_api_key"
  | "invalid_request"
  | "unauthorized"
  | "rate_limited"
  | "upstream_error"
  | "empty_response";

export class GeminiServiceError extends Error {
  readonly code: GeminiErrorCode;
  readonly status: number;

  constructor(message: string, code: GeminiErrorCode, status: number) {
    super(message);
    this.name = "GeminiServiceError";
    this.code = code;
    this.status = status;
  }
}

function getServerApiKey(): string {
  if (typeof window !== "undefined") {
    throw new GeminiServiceError(
      "Gemini client cannot be invoked in the browser.",
      "unauthorized",
      500
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiServiceError(
      "GEMINI_API_KEY is not configured on the server.",
      "missing_api_key",
      500
    );
  }
  return apiKey;
}

export function getConfiguredGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;

function getClient(): GoogleGenAI {
  const apiKey = getServerApiKey();
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey });
    cachedApiKey = apiKey;
  }
  return cachedClient;
}

function extractTextFromInteraction(
  interaction: Interactions.Interaction
): string {
  if (interaction.output_text && interaction.output_text.trim().length > 0) {
    return interaction.output_text.trim();
  }

  if (Array.isArray(interaction.steps)) {
    const chunks: string[] = [];
    for (const step of interaction.steps) {
      if (step.type === "model_output" && Array.isArray(step.content)) {
        for (const part of step.content) {
          if (part.type === "text" && typeof part.text === "string") {
            chunks.push(part.text);
          }
        }
      }
    }
    const joined = chunks.join("").trim();
    if (joined.length > 0) {
      return joined;
    }
  }

  return "";
}

function mapUpstreamError(err: unknown): GeminiServiceError {
  if (err instanceof GeminiServiceError) {
    return err;
  }

  const statusCandidate =
    typeof err === "object" && err !== null
      ? (err as { status?: unknown; statusCode?: unknown }).status ??
        (err as { statusCode?: unknown }).statusCode
      : undefined;
  const numericStatus =
    typeof statusCandidate === "number" ? statusCandidate : undefined;

  const rawMessage =
    err instanceof Error ? err.message : "Unexpected Gemini API error.";

  if (numericStatus === 429 || rawMessage.toLowerCase().includes("rate limit")) {
    return new GeminiServiceError(
      "Gemini API rate limit reached. Wait a moment and retry.",
      "rate_limited",
      429
    );
  }

  if (numericStatus === 401 || numericStatus === 403) {
    return new GeminiServiceError(
      "Gemini API authentication failed. Check server GEMINI_API_KEY configuration.",
      "unauthorized",
      502
    );
  }

  if (numericStatus === 400 || numericStatus === 404) {
    return new GeminiServiceError(
      `Gemini request rejected (${numericStatus}). Verify GEMINI_MODEL (${getConfiguredGeminiModel()}) and request payload.`,
      "invalid_request",
      502
    );
  }

  if (
    (err instanceof Error && err.name === "APIConnectionTimeoutError") ||
    rawMessage.toLowerCase().includes("timed out")
  ) {
    return new GeminiServiceError(
      `Gemini request timed out for model "${getConfiguredGeminiModel()}". Verify GEMINI_MODEL in .env.local and retry.`,
      "upstream_error",
      504
    );
  }

  return new GeminiServiceError(
    "Failed to get a response from Gemini. Please try again.",
    "upstream_error",
    502
  );
}

export interface RunModelInteractionParams {
  systemInstruction: string;
  input: Interactions.InteractionCreateParams["input"];
  maxOutputTokens?: number;
  temperature?: number;
  thinkingLevel?: "minimal" | "low" | "medium" | "high";
  responseFormat?: Interactions.InteractionCreateParams["response_format"];
}

export async function runModelInteraction(
  params: RunModelInteractionParams
): Promise<string> {
  const ai = getClient();
  const model = getConfiguredGeminiModel();

  try {
    const interaction = await ai.interactions.create(
      {
        model,
        system_instruction: params.systemInstruction,
        input: params.input,
        store: false,
        generation_config: {
          max_output_tokens: params.maxOutputTokens ?? 400,
          temperature: params.temperature ?? 0.6,
          thinking_level: params.thinkingLevel,
        },
        response_format: params.responseFormat,
      },
      {
        timeout: 20000,
        maxRetries: 1,
      }
    );

    const text = extractTextFromInteraction(interaction);
    if (!text) {
      throw new GeminiServiceError(
        "Gemini returned an empty response.",
        "empty_response",
        502
      );
    }

    return text;
  } catch (err) {
    throw mapUpstreamError(err);
  }
}
