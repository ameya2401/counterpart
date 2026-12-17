"use client";

import { useState } from "react";
import type { CoachingReport, TranscriptTurn } from "@/lib/types";

interface SessionReportProps {
  turns: TranscriptTurn[];
  customerName: string;
  scenarioTitle: string;
  limitReached: boolean;
  isEvaluating: boolean;
  evaluationError: string | null;
  report: CoachingReport | null;
  onRetryEvaluation: () => void;
  onReset: () => void;
}

function formatTranscriptMarkdown(
  turns: TranscriptTurn[],
  customerName: string
): string {
  return turns
    .map((turn) => {
      const label =
        turn.speaker === "customer"
          ? `${customerName} (Customer)`
          : "You (Representative)";
      const modeNote = turn.inputMethod === "text" ? " [Text]" : "";
      return `- **[${turn.timestamp}] ${label}${modeNote}:** ${turn.text}`;
    })
    .join("\n");
}

function formatCoachingReportMarkdown(
  report: CoachingReport,
  turns: TranscriptTurn[],
  customerName: string,
  scenarioTitle: string
): string {
  const criteriaLines = report.criteria
    .map(
      (c) =>
        `### ${c.label}: ${c.score}/${c.maxScore}\n- **Assessment:** ${c.rationale}\n- **Evidence:** "${c.evidenceQuote}"`
    )
    .join("\n\n");

  return [
    `# Counterpart Coaching Report`,
    `**Scenario:** ${scenarioTitle}`,
    `**Overall Score:** ${report.overallPercentage}% (${report.totalScore}/${report.maxTotalScore})`,
    "",
    `## Customer Main Concern`,
    report.customerMainConcern,
    "",
    `## Price Objection Handled`,
    `**Status:** ${report.handledPriceObjection.handled ? "Yes" : "No"} — ${report.handledPriceObjection.summary}`,
    "",
    `## Evaluation Criteria`,
    criteriaLines,
    "",
    `## What Went Well`,
    ...report.wentWell.map((item) => `- ${item}`),
    "",
    `## Missed Opportunities`,
    ...report.missed.map((item) => `- ${item}`),
    "",
    `## Specific Improvement`,
    report.specificImprovement,
    "",
    `## Recommended Next Practice Objective`,
    report.recommendedPracticeObjective,
    "",
    `## Coaching Note`,
    report.coachingNote,
    "",
    `## Session Transcript`,
    formatTranscriptMarkdown(turns, customerName),
    "",
  ].join("\n");
}

export function SessionReport({
  turns,
  customerName,
  scenarioTitle,
  limitReached,
  isEvaluating,
  evaluationError,
  report,
  onRetryEvaluation,
  onReset,
}: SessionReportProps) {
  const [copied, setCopied] = useState(false);

  const repTurns = turns.filter((t) => t.speaker === "representative").length;

  async function handleCopyReport() {
    const content = report
      ? formatCoachingReportMarkdown(report, turns, customerName, scenarioTitle)
      : formatTranscriptMarkdown(turns, customerName);

    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  function handleDownloadReport() {
    if (!report) return;
    const markdown = formatCoachingReportMarkdown(
      report,
      turns,
      customerName,
      scenarioTitle
    );
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const link = document.createElement("a");
    link.href = url;
    link.download = `counterpart-coaching-report-${dateStamp}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  if (isEvaluating) {
    return (
      <section
        aria-label="Evaluating session"
        className="rounded-[12px] border border-[#ebebeb] bg-[#ffffff] p-6"
      >
        <p className="font-mono text-[12px] font-medium uppercase tracking-wider text-[#8f8f8f]">
          Coaching Evaluation
        </p>
        <h2 className="mt-1 text-[20px] font-semibold tracking-[-0.4px] text-[#171717]">
          Evaluating your conversation...
        </h2>
        <p className="mt-2 text-[14px] leading-5 text-[#4d4d4d]">
          Reviewing your transcript across all five sales coaching criteria. Your
          transcript remains visible below.
        </p>
      </section>
    );
  }

  if (evaluationError) {
    return (
      <section
        aria-label="Evaluation error"
        className="rounded-[12px] border border-[#ebebeb] bg-[#ffffff] p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[12px] font-medium uppercase tracking-wider text-[#ee0000]">
              Evaluation Error
            </p>
            <h2 className="mt-1 text-[20px] font-semibold tracking-[-0.4px] text-[#171717]">
              Could not generate coaching report
            </h2>
            <p className="mt-1.5 text-[14px] leading-5 text-[#c50000]">
              {evaluationError}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRetryEvaluation}
              className="h-9 rounded-[6px] bg-[#171717] px-3.5 text-[14px] font-medium text-[#ffffff] transition-colors hover:bg-[#333333]"
            >
              Retry Evaluation
            </button>
            <button
              type="button"
              onClick={handleCopyReport}
              disabled={turns.length === 0}
              className="h-9 rounded-[6px] border border-[#ebebeb] bg-[#ffffff] px-3 text-[14px] font-medium text-[#171717] transition-colors hover:bg-[#fafafa]"
            >
              {copied ? "Copied Transcript" : "Copy Transcript"}
            </button>
            <button
              type="button"
              onClick={onReset}
              className="h-9 rounded-[6px] border border-[#ebebeb] bg-[#ffffff] px-3 text-[14px] font-medium text-[#4d4d4d] transition-colors hover:bg-[#fafafa]"
            >
              Start New Session
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!report) {
    return (
      <section
        aria-label="Session summary"
        className="rounded-[12px] border border-[#ebebeb] bg-[#ffffff] p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[12px] font-medium uppercase tracking-wider text-[#8f8f8f]">
              Session Ended
            </p>
            <h2 className="mt-1 text-[20px] font-semibold tracking-[-0.4px] text-[#171717]">
              No representative turns to evaluate
            </h2>
            <p className="mt-1 text-[14px] leading-5 text-[#4d4d4d]">
              {repTurns === 0
                ? `You ended the session before responding to ${customerName}. Start a new session and complete at least one turn to receive a coaching report.`
                : "Coaching report is unavailable."}
            </p>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="h-9 rounded-[6px] bg-[#171717] px-3.5 text-[14px] font-medium text-[#ffffff] transition-colors hover:bg-[#333333]"
          >
            Start New Session
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Coaching report"
      className="space-y-6 rounded-[12px] border border-[#ebebeb] bg-[#ffffff] p-6"
    >
      {/* Header & Actions */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ebebeb] pb-5">
        <div>
          <p className="font-mono text-[12px] font-medium uppercase tracking-wider text-[#8f8f8f]">
            Post-Call Coaching Report
          </p>
          <div className="mt-1.5 flex items-baseline gap-3">
            <h2 className="text-[32px] font-semibold leading-10 tracking-[-1.28px] text-[#171717]">
              {report.overallPercentage}%
            </h2>
            <span className="font-mono text-[13px] text-[#4d4d4d]">
              {report.totalScore} / {report.maxTotalScore} points
            </span>
          </div>
          <p className="mt-1 text-[13px] text-[#4d4d4d]">
            {limitReached
              ? "Evaluated after reaching the 12-turn practice limit."
              : `Evaluated across ${repTurns} representative ${repTurns === 1 ? "turn" : "turns"}.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyReport}
            className="h-9 rounded-[6px] border border-[#ebebeb] bg-[#ffffff] px-3 text-[14px] font-medium text-[#171717] transition-colors hover:bg-[#fafafa]"
          >
            {copied ? "Copied Report" : "Copy Report"}
          </button>
          <button
            type="button"
            onClick={handleDownloadReport}
            className="h-9 rounded-[6px] border border-[#ebebeb] bg-[#ffffff] px-3 text-[14px] font-medium text-[#171717] transition-colors hover:bg-[#fafafa]"
          >
            Download Report
          </button>
          <button
            type="button"
            onClick={onReset}
            className="h-9 rounded-[6px] bg-[#171717] px-3.5 text-[14px] font-medium text-[#ffffff] transition-colors hover:bg-[#333333]"
          >
            New Session
          </button>
        </div>
      </div>

      {/* Customer Concern & Price Objection */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-[8px] border border-[#ebebeb] bg-[#fafafa] p-4">
          <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#8f8f8f]">
            Customer Main Concern
          </p>
          <p className="mt-1.5 text-[14px] leading-5 text-[#171717]">
            {report.customerMainConcern}
          </p>
        </div>
        <div className="rounded-[8px] border border-[#ebebeb] bg-[#fafafa] p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#8f8f8f]">
              Price Objection Handled
            </p>
            <span
              className={`rounded-[6px] border px-2 py-0.5 font-mono text-[11px] font-medium ${
                report.handledPriceObjection.handled
                  ? "border-[#ebebeb] bg-[#ffffff] text-[#171717]"
                  : "border-[#ebebeb] bg-[#ffefcf] text-[#ab570a]"
              }`}
            >
              {report.handledPriceObjection.handled ? "Yes" : "Needs Work"}
            </span>
          </div>
          <p className="mt-1.5 text-[14px] leading-5 text-[#4d4d4d]">
            {report.handledPriceObjection.summary}
          </p>
        </div>
      </div>

      {/* Five Evaluation Criteria */}
      <div>
        <h3 className="font-mono text-[12px] font-medium uppercase tracking-wider text-[#8f8f8f]">
          Criteria Breakdown (0–5)
        </h3>
        <div className="mt-3 space-y-3">
          {report.criteria.map((item) => (
            <div
              key={item.key}
              className="rounded-[8px] border border-[#ebebeb] bg-[#ffffff] p-4"
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[14px] font-semibold text-[#171717]">
                  {item.label}
                </span>
                <span className="font-mono text-[13px] font-semibold text-[#171717]">
                  {item.score}/{item.maxScore}
                </span>
              </div>
              <p className="mt-1.5 text-[13px] leading-5 text-[#4d4d4d]">
                {item.rationale}
              </p>
              <div className="mt-2.5 rounded-[6px] border border-[#ebebeb] bg-[#fafafa] px-3 py-2">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#8f8f8f]">
                  Transcript Evidence
                </p>
                <p className="mt-0.5 text-[12px] leading-5 text-[#4d4d4d]">
                  &ldquo;{item.evidenceQuote}&rdquo;
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Strengths & Missed Opportunities */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-[8px] border border-[#ebebeb] bg-[#fafafa] p-4">
          <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#8f8f8f]">
            What Went Well
          </p>
          <ul className="mt-2 space-y-1.5 text-[13px] leading-5 text-[#4d4d4d]">
            {report.wentWell.map((item, idx) => (
              <li key={idx} className="flex gap-2">
                <span className="font-mono text-[#171717]">+</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-[8px] border border-[#ebebeb] bg-[#fafafa] p-4">
          <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#8f8f8f]">
            Missed Opportunities
          </p>
          <ul className="mt-2 space-y-1.5 text-[13px] leading-5 text-[#4d4d4d]">
            {report.missed.map((item, idx) => (
              <li key={idx} className="flex gap-2">
                <span className="font-mono text-[#8f8f8f]">—</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Specific Improvement, Next Objective & Coaching Note */}
      <div className="space-y-3 border-t border-[#ebebeb] pt-5">
        <div className="rounded-[8px] border border-[#ebebeb] bg-[#ffffff] p-4">
          <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#8f8f8f]">
            One Specific Improvement
          </p>
          <p className="mt-1 text-[14px] leading-5 text-[#171717]">
            {report.specificImprovement}
          </p>
        </div>

        <div className="rounded-[8px] border border-[#ebebeb] bg-[#ffffff] p-4">
          <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#8f8f8f]">
            Recommended Practice Objective
          </p>
          <p className="mt-1 text-[14px] leading-5 text-[#171717]">
            {report.recommendedPracticeObjective}
          </p>
        </div>

        <div className="rounded-[8px] border border-[#ebebeb] bg-[#fafafa] p-4">
          <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#8f8f8f]">
            Coaching Note
          </p>
          <p className="mt-1 text-[13px] leading-5 text-[#4d4d4d]">
            {report.coachingNote}
          </p>
        </div>
      </div>
    </section>
  );
}
