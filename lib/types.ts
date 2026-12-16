export type Speaker = "customer" | "representative";

export type InputMethod = "voice" | "text";

export type SessionStatus =
  | "idle"
  | "listening"
  | "processing"
  | "speaking"
  | "ended"
  | "error";

export interface TranscriptTurn {
  id: string;
  speaker: Speaker;
  text: string;
  timestamp: string;
  inputMethod?: InputMethod;
}

export interface PolicyReferenceItem {
  label: string;
  value: string;
  note?: string;
}

export interface ScenarioConfig {
  id: string;
  title: string;
  subtitle: string;
  customerName: string;
  summary: string;
  repObjectives: string[];
  policyReference: PolicyReferenceItem[];
  competitorCaveat: string;
  openingStatement: string;
  maxRepresentativeTurns: number;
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

export interface CategoryScore {
  category: string;
  score: number;
  maxScore: number;
  rationale: string;
  evidenceQuote: string;
}

export interface CoachingReport {
  overallScore: number;
  summary: string;
  categories: CategoryScore[];
  wentWell: string[];
  couldImprove: string[];
  recommendedAction: string;
}
