"use client";

import type { SessionStatus, Speaker } from "@/lib/types";

interface StatusIndicatorProps {
  status: SessionStatus;
  currentSpeaker: Speaker | null;
  customerName: string;
  voiceModeEnabled: boolean;
  exchangesCount: number;
  maxExchanges: number;
}

interface StatusDisplay {
  label: string;
  detail: string;
  dotClass: string;
}

function getStatusDisplay(
  status: SessionStatus,
  currentSpeaker: Speaker | null,
  customerName: string,
  voiceModeEnabled: boolean
): StatusDisplay {
  switch (status) {
    case "idle":
      return {
        label: "Ready",
        detail: `Start a session to hear ${customerName}'s opening objection.`,
        dotClass: "bg-[#8f8f8f]",
      };
    case "speaking":
      return {
        label: "Speaking",
        detail: `${customerName} is speaking. Microphone is paused to prevent echo.`,
        dotClass: "bg-[#171717] animate-pulse",
      };
    case "listening":
      return voiceModeEnabled
        ? {
            label: "Listening",
            detail: "Your turn — speak clearly into your microphone (en-IN).",
            dotClass: "bg-[#0070f3] animate-pulse",
          }
        : {
            label: "Waiting for Reply",
            detail: "Text input fallback active — type and send your response.",
            dotClass: "bg-[#4d4d4d]",
          };
    case "processing":
      return {
        label: "Processing",
        detail: `${customerName} is considering your response...`,
        dotClass: "bg-[#f5a623] animate-pulse",
      };
    case "evaluating":
      return {
        label: "Evaluating",
        detail: "Analyzing your transcript and building your coaching report...",
        dotClass: "bg-[#0070f3] animate-pulse",
      };
    case "ended":
      return {
        label: "Session Ended",
        detail: "Review your coaching report and transcript below.",
        dotClass: "bg-[#171717]",
      };
    case "error":
      return {
        label: "Attention Needed",
        detail:
          currentSpeaker === "representative"
            ? "Check microphone status, retry your turn, or continue with text input."
            : "Recoverable issue encountered. Your transcript is preserved.",
        dotClass: "bg-[#ee0000]",
      };
  }
}

export function StatusIndicator({
  status,
  currentSpeaker,
  customerName,
  voiceModeEnabled,
  exchangesCount,
  maxExchanges,
}: StatusIndicatorProps) {
  const display = getStatusDisplay(
    status,
    currentSpeaker,
    customerName,
    voiceModeEnabled
  );

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#ebebeb] bg-[#ffffff] px-4 py-3">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={`h-2.5 w-2.5 shrink-0 rounded-full ${display.dotClass}`}
        />
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[12px] font-medium uppercase tracking-wider text-[#171717]">
              {display.label}
            </span>
            {currentSpeaker && (
              <span className="rounded-[6px] bg-[#f2f2f2] px-2 py-0.5 font-mono text-[11px] text-[#4d4d4d]">
                {currentSpeaker === "customer"
                  ? `Speaker: ${customerName}`
                  : "Speaker: You"}
              </span>
            )}
          </div>
          <p className="text-[13px] leading-5 text-[#4d4d4d]">{display.detail}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 font-mono text-[12px] text-[#8f8f8f]">
        <span>
          Turns {exchangesCount}/{maxExchanges}
        </span>
      </div>
    </div>
  );
}
