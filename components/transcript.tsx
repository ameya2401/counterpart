"use client";

import { useEffect, useRef } from "react";
import type { TranscriptTurn } from "@/lib/types";

interface TranscriptProps {
  turns: TranscriptTurn[];
  interimText: string;
  customerName: string;
}

export function Transcript({
  turns,
  interimText,
  customerName,
}: TranscriptProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [turns.length, interimText]);

  return (
    <section
      aria-label="Conversation transcript"
      className="flex flex-col rounded-[12px] border border-[#ebebeb] bg-[#ffffff]"
    >
      <div className="flex items-center justify-between border-b border-[#ebebeb] px-5 py-3">
        <h2 className="font-mono text-[12px] font-medium uppercase tracking-wider text-[#8f8f8f]">
          Transcript
        </h2>
        <span className="font-mono text-[12px] text-[#8f8f8f]">
          {turns.length} {turns.length === 1 ? "message" : "messages"}
        </span>
      </div>

      <div className="max-h-[380px] min-h-[240px] space-y-3 overflow-y-auto px-5 py-4">
        {turns.length === 0 && !interimText ? (
          <div className="flex h-[200px] flex-col items-center justify-center text-center">
            <p className="text-[14px] font-medium text-[#171717]">
              No conversation recorded yet
            </p>
            <p className="mt-1 max-w-sm text-[13px] leading-5 text-[#8f8f8f]">
              Start the session to hear {customerName}&apos;s opening objection and
              begin practicing your response.
            </p>
          </div>
        ) : (
          turns.map((turn) => {
            const isCustomer = turn.speaker === "customer";
            return (
              <div
                key={turn.id}
                className={`rounded-[8px] border px-4 py-3 ${
                  isCustomer
                    ? "border-[#ebebeb] bg-[#fafafa]"
                    : "border-[#ebebeb] bg-[#ffffff]"
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-semibold text-[#171717]">
                      {isCustomer ? `${customerName} (Customer)` : "You (Representative)"}
                    </span>
                    {turn.inputMethod === "text" && (
                      <span className="rounded-[6px] border border-[#ebebeb] bg-[#f2f2f2] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#4d4d4d]">
                        Text
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-[#8f8f8f]">
                    {turn.timestamp}
                  </span>
                </div>
                <p className="text-[14px] leading-6 text-[#4d4d4d]">{turn.text}</p>
              </div>
            );
          })
        )}

        {interimText && (
          <div className="rounded-[8px] border border-dashed border-[#d3e5ff] bg-[#fafafa] px-4 py-3">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[13px] font-medium text-[#0070f3]">
                You (Listening...)
              </span>
              <span className="font-mono text-[11px] text-[#8f8f8f]">Live</span>
            </div>
            <p className="text-[14px] leading-6 text-[#4d4d4d]">{interimText}</p>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </section>
  );
}
