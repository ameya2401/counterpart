import type { ScenarioConfig } from "./types";

export const DEFAULT_RECOGNITION_LANG = "en-IN";
export const MAX_REPRESENTATIVE_TURNS = 12;

export const RENEWAL_SCENARIO: ScenarioConfig = {
  id: "family-health-renewal-neha",
  title: "Family Health Policy Renewal Objection",
  subtitle: "Customer retention & value discovery call",
  customerName: "Neha",
  summary:
    "Neha is deciding whether to renew her family health insurance policy or switch to a cheaper quote she recently received. She is price-conscious and slightly impatient, and has not shared what matters to her beyond the premium.",
  repObjectives: [
    "Understand why Neha is considering switching before pitching features.",
    "Discover what she values beyond price (continuity, actual coverage clarity).",
    "Handle objections calmly without guessing what the competitor covers.",
    "Explain the fictional policy terms accurately.",
    "Agree on a reasonable, concrete next step.",
  ],
  policyReference: [
    {
      label: "Sum insured",
      value: "₹10 lakh",
    },
    {
      label: "Annual premium",
      value: "₹18,400",
    },
    {
      label: "Restoration benefit",
      value: "1 restoration / policy year",
      note: "Applies after the base sum insured is exhausted.",
    },
    {
      label: "Selected-condition waiting period",
      value: "24 months",
    },
  ],
  competitorCaveat:
    "Competitor coverage is unknown. Do not assume the cheaper quote offers equivalent protection.",
  openingStatement:
    "Hi, look—I got my renewal notice for ₹18,400, and honestly it feels too high this year. Another insurer quoted me noticeably less for ₹10 lakh, so unless there is a solid reason to stay, I am thinking of switching.",
  maxRepresentativeTurns: MAX_REPRESENTATIVE_TURNS,
};
