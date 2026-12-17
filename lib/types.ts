export type Speaker = "customer" | "representative";

export type InputMethod = "voice" | "text";

export type SessionStatus =
  | "idle"
  | "listening"
  | "processing"
  | "speaking"
  | "evaluating"
  | "ended"
  | "error";

export interface TranscriptTurn {
  id: string;
  speaker: Speaker;
  text: string;
  timestamp: string;
  inputMethod?: InputMethod;
}

export interface ConversationHistoryItem {
  speaker: Speaker;
  text: string;
}

export interface PolicyReferenceItem {
  label: string;
  value: string;
  note?: string;
}

export type CustomerGender = "female" | "male";

export interface ScenarioConfig {
  id: string;
  title: string;
  subtitle: string;
  customerName: string;
  customerGender: CustomerGender;
  summary: string;
  repObjectives: string[];
  policyReference: PolicyReferenceItem[];
  competitorCaveat: string;
  openingStatement: string;
  maxRepresentativeTurns: number;
}

export interface ServerCustomerPersona {
  scenarioId: string;
  customerName: string;
  customerGender?: CustomerGender;
  roleSummary: string;
  personalityTraits: string[];
  surfaceSituation: string[];
  hiddenInformation: string[];
  policyFacts: string[];
  boundaries: string[];
  openingStatement: string;
}

export interface SpeechCapabilities {
  recognitionSupported: boolean;
  synthesisSupported: boolean;
}

export type SpeechErrorCode =
  | "unsupported"
  | "permission-denied"
  | "no-microphone"
  | "no-speech"
  | "aborted"
  | "network"
  | "synthesis-failed"
  | "unknown";

export interface SpeechError {
  code: SpeechErrorCode;
  message: string;
}

export type EvaluationCriterionKey =
  | "discovery_and_questioning"
  | "active_listening_and_empathy"
  | "objection_handling"
  | "product_explanation_accuracy"
  | "establishing_next_step";

export interface CriterionScore {
  key: EvaluationCriterionKey;
  label: string;
  score: number; // 0-5
  maxScore: 5;
  rationale: string;
  evidenceQuote: string;
}

export interface PriceObjectionAssessment {
  handled: boolean;
  summary: string;
}

export interface CoachingReport {
  overallPercentage: number; // 0-100 computed from the five 0-5 criteria
  totalScore: number; // 0-25
  maxTotalScore: 25;
  customerMainConcern: string;
  handledPriceObjection: PriceObjectionAssessment;
  criteria: CriterionScore[];
  wentWell: string[];
  missed: string[];
  specificImprovement: string;
  recommendedPracticeObjective: string;
  coachingNote: string;
}

export interface CustomerTurnRequest {
  scenarioId: string;
  currentStatement: string;
  history: ConversationHistoryItem[];
}

export interface CustomerTurnResponse {
  reply: string;
}

export interface EvaluateRequest {
  scenarioId: string;
  transcript: ConversationHistoryItem[];
}

export interface EvaluateResponse {
  report: CoachingReport;
}
