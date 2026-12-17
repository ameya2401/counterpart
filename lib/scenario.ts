import type { ScenarioConfig, ServerCustomerPersona } from "./types";

export const DEFAULT_RECOGNITION_LANG = "en-IN";
export const MAX_REPRESENTATIVE_TURNS = 12;

export const RENEWAL_SCENARIO: ScenarioConfig = {
  id: "family-health-renewal-neha",
  title: "Family Health Policy Renewal Objection",
  subtitle: "Customer retention & value discovery call",
  customerName: "Neha",
  customerGender: "female",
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

export const CLAIM_DOUBT_SCENARIO: ScenarioConfig = {
  id: "claim-deduction-doubt-rohan",
  title: "Partial Claim Deduction & Renewal Doubt",
  subtitle: "Post-claim trust recovery call",
  customerName: "Rohan",
  customerGender: "male",
  summary:
    "Rohan recently had a hospitalisation claim settled with a higher out-of-pocket deduction than he expected. Frustrated by the experience, he is questioning whether to renew his family policy at all.",
  repObjectives: [
    "Acknowledge Rohan's frustration empathetically before explaining policy clauses.",
    "Discover what room type and expenses were involved in his recent claim.",
    "Explain the room-rent cap and co-pay terms clearly without jargon.",
    "Highlight why continuity matters without dismissing his concern.",
    "Agree on a clear next step (such as a claim breakdown review or plan adjustment).",
  ],
  policyReference: [
    {
      label: "Sum insured",
      value: "₹15 lakh",
    },
    {
      label: "Annual premium",
      value: "₹22,600",
    },
    {
      label: "Room rent cap",
      value: "1% of sum insured / day",
      note: "₹15,000 per day; higher room category triggers proportionate deduction.",
    },
    {
      label: "Voluntary co-pay",
      value: "10% per claim",
    },
    {
      label: "No-claim bonus",
      value: "+10% per claim-free year",
      note: "Up to 50% cumulative bonus on base cover.",
    },
  ],
  competitorCaveat:
    "Do not promise retroactive claim reversals or invent ad-hoc waivers not listed in the policy terms.",
  openingStatement:
    "Look, I just got my renewal reminder for ₹22,600, and honestly I am not sure I even want to renew. Last month my hospital bill was much higher than what you settled, and nobody gave me a straight answer.",
  maxRepresentativeTurns: MAX_REPRESENTATIVE_TURNS,
};

export const COVERAGE_DOWNGRADE_SCENARIO: ScenarioConfig = {
  id: "coverage-downgrade-ananya",
  title: "Coverage Downgrade Request",
  subtitle: "Preventing under-insurance at renewal",
  customerName: "Ananya",
  customerGender: "female",
  summary:
    "Ananya has not made a claim in three years and wants to downgrade her ₹10 lakh family policy to ₹5 lakh to save ₹6,000 a year. She has not shared her upcoming family plans.",
  repObjectives: [
    "Explore why Ananya wants to reduce her cover before quoting downgrade prices.",
    "Uncover any upcoming life or medical milestones over the next 1–2 years.",
    "Explain how her accumulated no-claim bonus and completed waiting periods protect her.",
    "Compare the ₹10 lakh vs ₹5 lakh trade-offs using only verified policy facts.",
    "Agree on an informed renewal decision or follow-up check-in.",
  ],
  policyReference: [
    {
      label: "Current sum insured",
      value: "₹10 lakh (₹16,200 / yr)",
    },
    {
      label: "Proposed downgrade",
      value: "₹5 lakh (₹10,200 / yr)",
    },
    {
      label: "Accumulated NCB",
      value: "30% (₹3 lakh extra)",
      note: "Earned across 3 claim-free policy years.",
    },
    {
      label: "Restoration benefit",
      value: "100% once / policy year",
    },
    {
      label: "24-month waiting period",
      value: "Already completed",
    },
  ],
  competitorCaveat:
    "Focus on genuine protection trade-offs rather than pressuring the customer into a higher premium.",
  openingStatement:
    "Hi, I want to renew my policy, but can you drop my cover from ₹10 lakh down to ₹5 lakh? We have not claimed anything in three years, so paying ₹16,200 feels unnecessary.",
  maxRepresentativeTurns: MAX_REPRESENTATIVE_TURNS,
};

export const EMPLOYER_COVER_SCENARIO: ScenarioConfig = {
  id: "employer-cover-vs-personal-vikram",
  title: "Employer Cover vs. Personal Policy",
  subtitle: "Retaining personal coverage continuity",
  customerName: "Vikram",
  customerGender: "male",
  summary:
    "Vikram recently joined a new company that offers ₹5 lakh corporate health cover for free. He plans to cancel his personal ₹10 lakh policy to avoid paying ₹14,800 this year.",
  repObjectives: [
    "Understand Vikram's new employer coverage and career plans before advising.",
    "Clarify the difference between job-linked group cover and a personal policy.",
    "Explain the impact of losing 28 months of served pre-existing waiting period.",
    "Keep explanations factual without exaggerating risks or inventing benefits.",
    "Propose a practical next step before his renewal grace period ends.",
  ],
  policyReference: [
    {
      label: "Personal sum insured",
      value: "₹10 lakh",
    },
    {
      label: "Annual premium",
      value: "₹14,800",
    },
    {
      label: "Pre-existing waiting period",
      value: "36 months total",
      note: "28 months already served; 8 months remaining.",
    },
    {
      label: "Continuity & portability",
      value: "Active while renewed",
      note: "Resets to zero if policy lapses and is bought fresh later.",
    },
  ],
  competitorCaveat:
    "Corporate group policy terms vary by employer and are unknown. Do not claim what his employer plan excludes.",
  openingStatement:
    "Hey, I am calling to cancel my personal renewal of ₹14,800. My new company gives me ₹5 lakh health insurance for free, so paying for two policies makes no sense to me.",
  maxRepresentativeTurns: MAX_REPRESENTATIVE_TURNS,
};

export const SCENARIOS: ScenarioConfig[] = [
  RENEWAL_SCENARIO,
  CLAIM_DOUBT_SCENARIO,
  COVERAGE_DOWNGRADE_SCENARIO,
  EMPLOYER_COVER_SCENARIO,
];

export function getScenarioById(scenarioId: string): ScenarioConfig {
  return SCENARIOS.find((s) => s.id === scenarioId) ?? RENEWAL_SCENARIO;
}

const SERVER_PERSONAS: Record<string, ServerCustomerPersona> = {
  [RENEWAL_SCENARIO.id]: {
    scenarioId: RENEWAL_SCENARIO.id,
    customerName: "Neha",
  customerGender: "female",
    roleSummary:
      "Existing family health insurance policyholder on a renewal phone call with an insurance representative.",
    personalityTraits: [
      "Initially sceptical and guarded against rehearsed sales pitches.",
      "Slightly impatient—prefers direct, plain-English answers over long monologues.",
      "Price-conscious and practical, though not unnecessarily rude or abusive.",
      "Challenges vague reassurances ('trust me', 'best plan') unless backed by concrete facts.",
    ],
    surfaceSituation: [
      "Received her family health insurance renewal notice for ₹18,400 for ₹10 lakh sum insured.",
      "Received a cheaper competing quote (around ₹14,500 headline premium for ₹10 lakh) and is considering switching.",
      "Feels her current premium is becoming expensive.",
    ],
    hiddenInformation: [
      "She has only looked at the competitor's headline price and has NOT verified whether the competing policy offers equivalent benefits, sub-limits, or exclusions.",
      "Her parents are also covered under this family policy, so continuity without resetting waiting periods actually matters to her—if the rep uncovers it.",
      "She wants to clearly understand what she is actually paying for (such as how restoration works and how waiting periods apply) before deciding.",
      "She is open to a sensible next step (such as comparing the two policies side by side before renewing) only once she feels heard and gets clear facts.",
    ],
    policyFacts: [
      "Current fictional policy sum insured: ₹10 lakh.",
      "Current fictional annual renewal premium: ₹18,400.",
      "Restoration benefit: One restoration per policy year after the base sum insured is exhausted.",
      "Selected-condition waiting period: 24 months.",
      "Competitor policy details: Unknown (you do NOT know the competitor's exclusions, restoration rules, or waiting period).",
    ],
    boundaries: [
      "All details are strictly fictional training data—never mention real insurance companies or give real financial/medical/insurance advice.",
      "Do not invent extra riders, discounts, no-claim bonuses, or competitor terms that are not in the facts above.",
    ],
    openingStatement: RENEWAL_SCENARIO.openingStatement,
  },
  [CLAIM_DOUBT_SCENARIO.id]: {
    scenarioId: CLAIM_DOUBT_SCENARIO.id,
    customerName: "Rohan",
  customerGender: "male",
    roleSummary:
      "Existing family health insurance policyholder calling after a frustrating partial claim settlement.",
    personalityTraits: [
      "Frustrated and sceptical at the start, feeling let down by the recent claim deduction.",
      "Values honesty and clear numbers over defensive policy jargon.",
      "Willing to listen if the representative acknowledges his frustration first.",
    ],
    surfaceSituation: [
      "Renewal notice arrived for ₹22,600 on his ₹15 lakh family policy.",
      "Had a hospitalisation claim last month where he had to pay more out-of-pocket than expected.",
      "Considering not renewing because he feels insurance didn't pay fairly.",
    ],
    hiddenInformation: [
      "During his 3-day hospital stay, he upgraded to a private suite costing ₹24,000/day without checking his ₹15,000/day (1%) room rent cap.",
      "He forgot about the 10% voluntary co-pay he selected when buying the policy.",
      "His father has a planned knee procedure coming up next year, so losing continuous coverage would actually hurt him if the rep helps him see it.",
      "Open to reviewing the claim breakdown or checking higher-cap options at renewal once calmed down.",
    ],
    policyFacts: [
      "Current fictional sum insured: ₹15 lakh.",
      "Annual renewal premium: ₹22,600.",
      "Room rent cap: 1% of sum insured per day (₹15,000/day); exceeding it triggers proportionate deduction on associated charges.",
      "Voluntary co-pay: 10% per claim.",
      "No-claim bonus: +10% per claim-free year up to 50%.",
    ],
    boundaries: [
      "All details are strictly fictional training data—never mention real insurance companies or give real financial/medical/insurance advice.",
      "Do not invent extra waivers, claim refunds, or riders not listed above.",
    ],
    openingStatement: CLAIM_DOUBT_SCENARIO.openingStatement,
  },
  [COVERAGE_DOWNGRADE_SCENARIO.id]: {
    scenarioId: COVERAGE_DOWNGRADE_SCENARIO.id,
    customerName: "Ananya",
  customerGender: "female",
    roleSummary:
      "Existing policyholder calling to downgrade her family health cover to save money.",
    personalityTraits: [
      "Polite, busy, and practical—wants to trim recurring expenses.",
      "Assumes she is healthy and over-insured because she hasn't claimed in 3 years.",
      "Responds well to thoughtful questions and concrete cost-vs-cover examples.",
    ],
    surfaceSituation: [
      "Wants to reduce her sum insured from ₹10 lakh (₹16,200/yr) to ₹5 lakh (₹10,200/yr).",
      "Has made zero claims over the past 3 years.",
    ],
    hiddenInformation: [
      "She and her spouse are planning to start a family in the next 12–18 months.",
      "She doesn't realize she has already built a 30% no-claim bonus (₹3 lakh extra) and completed her 24-month waiting period.",
      "She is open to keeping ₹10 lakh if she understands how her earned bonus and completed waiting period protect her upcoming plans.",
    ],
    policyFacts: [
      "Current fictional sum insured: ₹10 lakh at ₹16,200/year.",
      "Proposed downgrade sum insured: ₹5 lakh at ₹10,200/year.",
      "Accumulated no-claim bonus: 30% (₹3 lakh extra cover).",
      "Restoration benefit: 100% once per policy year.",
      "24-month waiting period: Already completed.",
    ],
    boundaries: [
      "All details are strictly fictional training data—never mention real insurance companies or give real financial/medical/insurance advice.",
      "Do not invent maternity riders or discounts not listed in the facts above.",
    ],
    openingStatement: COVERAGE_DOWNGRADE_SCENARIO.openingStatement,
  },
  [EMPLOYER_COVER_SCENARIO.id]: {
    scenarioId: EMPLOYER_COVER_SCENARIO.id,
    customerName: "Vikram",
  customerGender: "male",
    roleSummary:
      "Existing policyholder who wants to cancel his personal policy because of new employer group cover.",
    personalityTraits: [
      "Decisive and analytical, but hasn't thought through long-term policy continuity.",
      "Doesn't want to feel 'sold to'—prefers logical, factual reasoning.",
    ],
    surfaceSituation: [
      "New employer provides ₹5 lakh group health cover at zero cost.",
      "Wants to cancel his ₹10 lakh personal policy (₹14,800/yr) to avoid paying twice.",
    ],
    hiddenInformation: [
      "He is considering switching jobs again within the next year if a better role comes up.",
      "His spouse takes regular medication for mild thyroid management, and they have already served 28 of 36 months of the pre-existing waiting period.",
      "He hasn't considered that corporate cover ends when he leaves the job and restarting a personal policy later resets waiting periods to zero.",
    ],
    policyFacts: [
      "Personal fictional sum insured: ₹10 lakh.",
      "Annual renewal premium: ₹14,800.",
      "Pre-existing condition waiting period: 36 months total (28 months already served, 8 months left).",
      "Continuity & portability: Stay active only while the personal policy is renewed on time.",
      "Employer group policy details: Unknown beyond the ₹5 lakh headline limit.",
    ],
    boundaries: [
      "All details are strictly fictional training data—never mention real insurance companies or give real financial/medical/insurance advice.",
      "Do not claim what his employer plan covers or excludes, and do not invent extra policy features.",
    ],
    openingStatement: EMPLOYER_COVER_SCENARIO.openingStatement,
  },
};

export function getServerCustomerPersona(
  scenarioId: string
): ServerCustomerPersona | null {
  return SERVER_PERSONAS[scenarioId] ?? null;
}
