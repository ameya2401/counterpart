"use client";

import { useState } from "react";
import type { TranscriptTurn } from "@/lib/types";

interface SessionReportProps {
  turns: TranscriptTurn[];
  customerName: string;
  limitReached: boolean;
  onReset: () => void;
}

function formatTranscriptText(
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
      return `[${turn.timestamp}] ${label}${modeNote}: ${turn.text}`;
    })
    .join("\n\n");
}

export function SessionReport({
  turns,
  customerName,
  limitReached,
  onReset,
}: SessionReportProps) {
  const [copied, setCopied] = useState(false);

  const repTurns = turns.filter((t) => t.speaker === "representative").length;
  const customerTurns = turns.filter((t) => t.speaker === "customer").length;

  async function handleCopyTranscript() {
    const formatted = formatTranscriptText(turns, customerName);
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section
      aria-label="Session report placeholder"
      className="rounded-[12px] border border-[#ebebeb] bg-[#ffffff] p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ebebeb] pb-4">
        <div>
          <p className="font-mono text-[12px] font-medium uppercase tracking-wider text-[#8f8f8f]">
            Coaching Report · Phase 1 Placeholder
          </p>
          <h2 className="mt-1 text-[20px] font-semibold tracking-[-0.4px] text-[#171717]">
            Practice Session Complete
          </h2>
          <p className="mt-1 text-[14px] leading-5 text-[#4d4d4d]">
            {limitReached
              ? "The 12-turn practice limit was reached. Your full transcript is preserved below."
              : "You ended the conversation. Your full transcript is preserved below."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyTranscript}
            disabled={turns.length === 0}
            className="h-9 rounded-[6px] border border-[#ebebeb] bg-[#ffffff] px-3 text-[14px] font-medium text-[#171717] transition-colors hover:bg-[#fafafa] disabled:cursor-not-allowed disabled:text-[#a1a1a1]"
          >
            {copied ? "Copied Transcript" : "Copy Transcript"}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="h-9 rounded-[6px] bg-[#171717] px-3.5 text-[14px] font-medium text-[#ffffff] transition-colors hover:bg-[#333333]"
          >
            Start New Session
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-[8px] border border-[#ebebeb] bg-[#fafafa] p-3.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#8f8f8f]">
            Representative Turns
          </p>
          <p className="mt-1 font-mono text-[20px] font-semibold text-[#171717]">
            {repTurns}
          </p>
        </div>
        <div className="rounded-[8px] border border-[#ebebeb] bg-[#fafafa] p-3.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#8f8f8f]">
            Customer Turns
          </p>
          <p className="mt-1 font-mono text-[20px] font-semibold text-[#171717]">
            {customerTurns}
          </p>
        </div>
        <div className="rounded-[8px] border border-[#ebebeb] bg-[#fafafa] p-3.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#8f8f8f]">
            Evaluation Status
          </p>
          <p className="mt-1 text-[14px] font-medium text-[#4d4d4d]">
            Pending Phase 2 (Gemini)
          </p>
        </div>
      </div>

      <div className="mt-5 rounded-[8px] border border-[#ebebeb] bg-[#fafafa] p-4">
        <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#8f8f8f]">
          Upcoming Coaching Breakdown (Phase 2)
        </p>
        <p className="mt-1.5 text-[13px] leading-5 text-[#4d4d4d]">
          Once Gemini evaluation is connected in Phase 2, ending a session will score{" "}
          <span className="font-medium text-[#171717]">
            Needs Discovery, Objection Handling, Product Accuracy, Communication Clarity,
            and Next Step
          </span>{" "}
          using verbatim quotes from your transcript, plus downloadable feedback.
        </p>
      </div>
    </section>
  );
}
