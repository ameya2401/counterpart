import type {
  CoachingReport,
  CriterionScore,
  EvaluationCriterionKey,
} from "./types";

export const EVALUATION_CRITERIA_META: Array<{
  key: EvaluationCriterionKey;
  label: string;
}> = [
  {
    key: "discovery_and_questioning",
    label: "Discovery and questioning",
  },
  {
    key: "active_listening_and_empathy",
    label: "Active listening and empathy",
  },
  {
    key: "objection_handling",
    label: "Objection handling",
  },
  {
    key: "product_explanation_accuracy",
    label: "Product explanation accuracy",
  },
  {
    key: "establishing_next_step",
    label: "Establishing a next step",
  },
];

export const EVALUATION_RESPONSE_FORMAT = {
  type: "text" as const,
  mime_type: "application/json" as const,
  schema: {
    type: "object",
    additionalProperties: false,
    required: [
      "customerMainConcern",
      "handledPriceObjection",
      "criteria",
      "wentWell",
      "missed",
      "specificImprovement",
      "recommendedPracticeObjective",
      "coachingNote",
    ],
    properties: {
      customerMainConcern: {
        type: "string",
        description: "The customer's primary concern grounded in the transcript.",
      },
      handledPriceObjection: {
        type: "object",
        additionalProperties: false,
        required: ["handled", "summary"],
        properties: {
          handled: { type: "boolean" },
          summary: { type: "string" },
        },
      },
      criteria: {
        type: "array",
        minItems: 5,
        maxItems: 5,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["key", "score", "rationale", "evidenceQuote"],
          properties: {
            key: {
              type: "string",
              enum: EVALUATION_CRITERIA_META.map((c) => c.key),
            },
            score: {
              type: "integer",
              minimum: 0,
              maximum: 5,
            },
            rationale: { type: "string" },
            evidenceQuote: { type: "string" },
          },
        },
      },
      wentWell: {
        type: "array",
        minItems: 1,
        maxItems: 5,
        items: { type: "string" },
      },
      missed: {
        type: "array",
        minItems: 1,
        maxItems: 5,
        items: { type: "string" },
      },
      specificImprovement: { type: "string" },
      recommendedPracticeObjective: { type: "string" },
      coachingNote: { type: "string" },
    },
  },
};

export class EvaluationValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EvaluationValidationError";
  }
}

function stripJsonCodeFences(rawText: string): string {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fencedMatch ? fencedMatch[1].trim() : trimmed;
}

function requireNonEmptyString(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new EvaluationValidationError(
      `Evaluation JSON field "${fieldName}" must be a non-empty string.`
    );
  }
  return value.trim();
}

function requireStringArray(value: unknown, fieldName: string): string[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new EvaluationValidationError(
      `Evaluation JSON field "${fieldName}" must be a non-empty array.`
    );
  }

  const cleaned = value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

  if (cleaned.length === 0) {
    throw new EvaluationValidationError(
      `Evaluation JSON field "${fieldName}" contained no valid string entries.`
    );
  }
  return cleaned;
}

function parseScore(value: unknown, key: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new EvaluationValidationError(
      `Criterion "${key}" score must be a finite number between 0 and 5.`
    );
  }
  const rounded = Math.round(value);
  if (rounded < 0 || rounded > 5) {
    throw new EvaluationValidationError(
      `Criterion "${key}" score (${value}) is outside the 0–5 range.`
    );
  }
  return rounded;
}

export function parseAndValidateCoachingReport(rawText: string): CoachingReport {
  const cleanedJson = stripJsonCodeFences(rawText);

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleanedJson);
  } catch {
    throw new EvaluationValidationError(
      "Evaluation output was not valid JSON."
    );
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new EvaluationValidationError("Evaluation output must be a JSON object.");
  }

  const record = parsed as Record<string, unknown>;

  const customerMainConcern = requireNonEmptyString(
    record.customerMainConcern,
    "customerMainConcern"
  );

  if (
    typeof record.handledPriceObjection !== "object" ||
    record.handledPriceObjection === null
  ) {
    throw new EvaluationValidationError(
      'Evaluation JSON field "handledPriceObjection" is missing.'
    );
  }

  const priceObjRecord = record.handledPriceObjection as Record<string, unknown>;
  if (typeof priceObjRecord.handled !== "boolean") {
    throw new EvaluationValidationError(
      'Evaluation JSON field "handledPriceObjection.handled" must be a boolean.'
    );
  }
  const priceObjSummary = requireNonEmptyString(
    priceObjRecord.summary,
    "handledPriceObjection.summary"
  );

  if (!Array.isArray(record.criteria)) {
    throw new EvaluationValidationError(
      'Evaluation JSON field "criteria" must be an array.'
    );
  }

  const byKey = new Map<string, Record<string, unknown>>();
  for (const item of record.criteria) {
    if (typeof item === "object" && item !== null) {
      const itemRecord = item as Record<string, unknown>;
      if (typeof itemRecord.key === "string") {
        byKey.set(itemRecord.key, itemRecord);
      }
    }
  }

  const criteria: CriterionScore[] = EVALUATION_CRITERIA_META.map((meta) => {
    const rawCriterion = byKey.get(meta.key);
    if (!rawCriterion) {
      throw new EvaluationValidationError(
        `Missing required evaluation criterion "${meta.key}".`
      );
    }

    return {
      key: meta.key,
      label: meta.label,
      score: parseScore(rawCriterion.score, meta.key),
      maxScore: 5,
      rationale: requireNonEmptyString(
        rawCriterion.rationale,
        `criteria.${meta.key}.rationale`
      ),
      evidenceQuote: requireNonEmptyString(
        rawCriterion.evidenceQuote,
        `criteria.${meta.key}.evidenceQuote`
      ),
    };
  });

  const totalScore = criteria.reduce((sum, item) => sum + item.score, 0);
  const maxTotalScore = 25 as const;
  const overallPercentage = Math.round((totalScore / maxTotalScore) * 100);

  return {
    overallPercentage,
    totalScore,
    maxTotalScore,
    customerMainConcern,
    handledPriceObjection: {
      handled: priceObjRecord.handled,
      summary: priceObjSummary,
    },
    criteria,
    wentWell: requireStringArray(record.wentWell, "wentWell"),
    missed: requireStringArray(record.missed, "missed"),
    specificImprovement: requireNonEmptyString(
      record.specificImprovement,
      "specificImprovement"
    ),
    recommendedPracticeObjective: requireNonEmptyString(
      record.recommendedPracticeObjective,
      "recommendedPracticeObjective"
    ),
    coachingNote: requireNonEmptyString(record.coachingNote, "coachingNote"),
  };
}
