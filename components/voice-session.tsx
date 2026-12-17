"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { DEFAULT_RECOGNITION_LANG, RENEWAL_SCENARIO } from "@/lib/scenario";
import {
  ensureMicrophonePermission,
  getSpeechCapabilities,
  speakCustomerResponse,
  startRecognitionTurn,
  stopAllSpeechSynthesis,
  warmUpSpeechVoices,
  type RecognitionHandle,
} from "@/lib/speech";
import type {
  CoachingReport,
  ConversationHistoryItem,
  CustomerTurnResponse,
  EvaluateResponse,
  InputMethod,
  ScenarioConfig,
  SessionStatus,
  Speaker,
  SpeechCapabilities,
  TranscriptTurn,
} from "@/lib/types";
import { SessionReport } from "./session-report";
import { StatusIndicator } from "./status-indicator";
import { Transcript } from "./transcript";

const EMPTY_CAPABILITIES: SpeechCapabilities = {
  recognitionSupported: false,
  synthesisSupported: false,
};

let cachedClientCapabilities: SpeechCapabilities | null = null;

function subscribeCapabilities() {
  return () => {};
}

function getClientCapabilitiesSnapshot(): SpeechCapabilities {
  if (!cachedClientCapabilities) {
    cachedClientCapabilities = getSpeechCapabilities();
  }
  return cachedClientCapabilities;
}

function getServerCapabilitiesSnapshot(): SpeechCapabilities {
  return EMPTY_CAPABILITIES;
}

function formatNowTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function createTurn(
  speaker: Speaker,
  text: string,
  inputMethod?: InputMethod
): TranscriptTurn {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    speaker,
    text,
    timestamp: formatNowTime(),
    inputMethod,
  };
}

function toHistoryItems(turns: TranscriptTurn[]): ConversationHistoryItem[] {
  return turns.map((turn) => ({
    speaker: turn.speaker,
    text: turn.text,
  }));
}

async function requestCustomerTurn(
  scenarioId: string,
  history: ConversationHistoryItem[],
  currentStatement: string
): Promise<string> {
  const response = await fetch("/api/customer-turn", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      scenarioId,
      currentStatement,
      history,
    }),
  });

  const payload = (await response.json().catch(() => null)) as
    | (CustomerTurnResponse & { error?: string })
    | null;

  if (!response.ok || !payload || typeof payload.reply !== "string") {
    throw new Error(
      payload?.error ||
        `Customer turn request failed (${response.status}). Please retry.`
    );
  }

  return payload.reply;
}

async function requestEvaluation(
  scenarioId: string,
  turns: TranscriptTurn[]
): Promise<CoachingReport> {
  const response = await fetch("/api/evaluate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      scenarioId,
      transcript: toHistoryItems(turns),
    }),
  });

  const payload = (await response.json().catch(() => null)) as
    | (EvaluateResponse & { error?: string })
    | null;

  if (!response.ok || !payload || !payload.report) {
    throw new Error(
      payload?.error ||
        `Evaluation request failed (${response.status}). Please retry.`
    );
  }

  return payload.report;
}

interface VoiceSessionProps {
  scenario?: ScenarioConfig;
}

export function VoiceSession({ scenario = RENEWAL_SCENARIO }: VoiceSessionProps) {
  const capabilities = useSyncExternalStore(
    subscribeCapabilities,
    getClientCapabilitiesSnapshot,
    getServerCapabilitiesSnapshot
  );

  const [status, setStatus] = useState<SessionStatus>("idle");
  const [currentSpeaker, setCurrentSpeaker] = useState<Speaker | null>(null);
  const [transcript, setTranscript] = useState<TranscriptTurn[]>([]);
  const [interimText, setInterimText] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingRetryStatement, setPendingRetryStatement] = useState<string | null>(
    null
  );
  const [voiceModeEnabled, setVoiceModeEnabled] = useState(false);
  const [textDraft, setTextDraft] = useState("");
  const [limitReached, setLimitReached] = useState(false);
  const [report, setReport] = useState<CoachingReport | null>(null);
  const [evaluationError, setEvaluationError] = useState<string | null>(null);

  const sessionRunIdRef = useRef(0);
  const isSubmittingTurnRef = useRef(false);
  const isEvaluatingRef = useRef(false);
  const recognitionHandleRef = useRef<RecognitionHandle | null>(null);
  const cancelSpeechRef = useRef<(() => void) | null>(null);
  const transcriptRef = useRef<TranscriptTurn[]>([]);
  const voiceModeRef = useRef(false);

  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  useEffect(() => {
    voiceModeRef.current = voiceModeEnabled;
  }, [voiceModeEnabled]);

  const stopActiveAudioAndMic = useCallback(() => {
    if (recognitionHandleRef.current) {
      recognitionHandleRef.current.abort();
      recognitionHandleRef.current = null;
    }
    if (cancelSpeechRef.current) {
      cancelSpeechRef.current();
      cancelSpeechRef.current = null;
    }
    stopAllSpeechSynthesis();
    setInterimText("");
  }, []);

  useEffect(() => {
    warmUpSpeechVoices();
    const handlePageHide = () => {
      sessionRunIdRef.current += 1;
      stopActiveAudioAndMic();
    };
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      sessionRunIdRef.current += 1;
      isEvaluatingRef.current = false;
      stopActiveAudioAndMic();
    };
  }, [stopActiveAudioAndMic]);

  const representativeTurnCount = transcript.filter(
    (turn) => turn.speaker === "representative"
  ).length;

  const runEvaluation = useCallback(async (turnsToEvaluate: TranscriptTurn[]) => {
    if (isEvaluatingRef.current) {
      return;
    }

    const runId = sessionRunIdRef.current;
    const hasRepTurns = turnsToEvaluate.some(
      (t) => t.speaker === "representative"
    );

    if (!hasRepTurns) {
      setReport(null);
      setEvaluationError(null);
      setStatus("ended");
      return;
    }

    isEvaluatingRef.current = true;
    setStatus("evaluating");
    setCurrentSpeaker(null);
    setEvaluationError(null);
    setReport(null);

    try {
      const evaluatedReport = await requestEvaluation(
        scenario.id,
        turnsToEvaluate
      );
      if (runId !== sessionRunIdRef.current) return;
      setReport(evaluatedReport);
      setStatus("ended");
    } catch (err) {
      if (runId !== sessionRunIdRef.current) return;
      setEvaluationError(
        err instanceof Error
          ? err.message
          : "Could not generate coaching report. Your transcript is preserved."
      );
      setStatus("ended");
    } finally {
      isEvaluatingRef.current = false;
    }
  }, [scenario.id]);

  const finishSession = useCallback(
    (reachedLimit: boolean) => {
      sessionRunIdRef.current += 1;
      isSubmittingTurnRef.current = false;
      stopActiveAudioAndMic();
      setCurrentSpeaker(null);
      setErrorMessage(null);
      setPendingRetryStatement(null);
      setLimitReached(reachedLimit);
      void runEvaluation(transcriptRef.current);
    },
    [runEvaluation, stopActiveAudioAndMic]
  );

  const beginListeningRef = useRef<(runId: number) => void>(() => {});
  const submitTurnRef = useRef<
    (
      text: string,
      method: InputMethod,
      runId: number,
      isRetry?: boolean
    ) => Promise<void>
  >(async () => {});

  const speakAndThenListen = useCallback(
    (customerText: string, runId: number, repTurnsSoFar: number) => {
      if (runId !== sessionRunIdRef.current) return;

      // Never allow SpeechRecognition to run while AI speech synthesis is active.
      if (recognitionHandleRef.current) {
        recognitionHandleRef.current.abort();
        recognitionHandleRef.current = null;
      }
      setInterimText("");
      setStatus("speaking");
      setCurrentSpeaker("customer");

      cancelSpeechRef.current = speakCustomerResponse({
        text: customerText,
        voiceGender: scenario.customerGender,
        onError: (speechErr) => {
          if (runId !== sessionRunIdRef.current) return;
          setErrorMessage(speechErr.message);
        },
        onEnd: () => {
          cancelSpeechRef.current = null;
          if (runId !== sessionRunIdRef.current) return;

          if (repTurnsSoFar >= scenario.maxRepresentativeTurns) {
            finishSession(true);
            return;
          }

          setStatus("listening");
          setCurrentSpeaker("representative");

          if (voiceModeRef.current) {
            beginListeningRef.current(runId);
          }
        },
      });
    },
    [finishSession, scenario.customerGender, scenario.maxRepresentativeTurns]
  );

  useEffect(() => {
    submitTurnRef.current = async (
      rawText: string,
      method: InputMethod,
      runId: number,
      isRetry = false
    ) => {
      const cleaned = rawText.trim();
      if (!cleaned) {
        setErrorMessage("Your message was empty. Speak clearly or type a response.");
        return;
      }

      if (runId !== sessionRunIdRef.current || isSubmittingTurnRef.current) {
        return;
      }

      if (recognitionHandleRef.current) {
        recognitionHandleRef.current.abort();
        recognitionHandleRef.current = null;
      }
      setInterimText("");

      isSubmittingTurnRef.current = true;
      setErrorMessage(null);
      setPendingRetryStatement(null);

      let priorHistory: ConversationHistoryItem[];
      let updatedTranscript: TranscriptTurn[];

      if (isRetry) {
        const current = transcriptRef.current;
        const lastTurn = current[current.length - 1];
        priorHistory =
          lastTurn && lastTurn.speaker === "representative"
            ? toHistoryItems(current.slice(0, -1))
            : toHistoryItems(current);
        updatedTranscript = current;
      } else {
        priorHistory = toHistoryItems(transcriptRef.current);
        const repTurn = createTurn("representative", cleaned, method);
        updatedTranscript = [...transcriptRef.current, repTurn];
        transcriptRef.current = updatedTranscript;
        setTranscript(updatedTranscript);
      }

      const repCount = updatedTranscript.filter(
        (t) => t.speaker === "representative"
      ).length;

      setStatus("processing");
      setCurrentSpeaker("customer");

      try {
        const reply = await requestCustomerTurn(scenario.id, priorHistory, cleaned);
        if (runId !== sessionRunIdRef.current) return;

        const customerTurn = createTurn("customer", reply);
        const withCustomerReply = [...transcriptRef.current, customerTurn];
        transcriptRef.current = withCustomerReply;
        setTranscript(withCustomerReply);

        isSubmittingTurnRef.current = false;
        speakAndThenListen(reply, runId, repCount);
      } catch (err) {
        if (runId !== sessionRunIdRef.current) return;
        isSubmittingTurnRef.current = false;
        setCurrentSpeaker("representative");
        setStatus("error");
        setPendingRetryStatement(cleaned);
        setErrorMessage(
          err instanceof Error
            ? err.message
            : `Could not get ${scenario.customerName}'s response. Your turn is preserved—please retry.`
        );
      }
    };
  }, [scenario.customerName, scenario.id, speakAndThenListen]);

  useEffect(() => {
    beginListeningRef.current = (runId: number) => {
      if (runId !== sessionRunIdRef.current) return;

      if (recognitionHandleRef.current) {
        recognitionHandleRef.current.abort();
        recognitionHandleRef.current = null;
      }

      setInterimText("");
      setStatus("listening");
      setCurrentSpeaker("representative");

      recognitionHandleRef.current = startRecognitionTurn({
        lang: DEFAULT_RECOGNITION_LANG,
        onInterim: (partial) => {
          if (runId !== sessionRunIdRef.current) return;
          setInterimText(partial);
        },
        onFinal: (finalText) => {
          recognitionHandleRef.current = null;
          if (runId !== sessionRunIdRef.current) return;
          setInterimText("");
          void submitTurnRef.current(finalText, "voice", runId);
        },
        onError: (speechErr) => {
          recognitionHandleRef.current = null;
          if (runId !== sessionRunIdRef.current) return;
          setInterimText("");

          if (speechErr.code === "aborted") {
            return;
          }

          if (
            speechErr.code === "permission-denied" ||
            speechErr.code === "no-microphone" ||
            speechErr.code === "unsupported"
          ) {
            voiceModeRef.current = false;
            setVoiceModeEnabled(false);
          }

          setErrorMessage(speechErr.message);
          setStatus("error");
          setCurrentSpeaker("representative");
        },
        onEnd: () => {
          recognitionHandleRef.current = null;
        },
      });
    };
  }, []);

  async function handleStartSession() {
    sessionRunIdRef.current += 1;
    const runId = sessionRunIdRef.current;

    stopActiveAudioAndMic();
    isSubmittingTurnRef.current = false;
    isEvaluatingRef.current = false;
    setLimitReached(false);
    setErrorMessage(null);
    setPendingRetryStatement(null);
    setReport(null);
    setEvaluationError(null);
    setTextDraft("");

    let canUseVoice = capabilities.recognitionSupported;
    if (canUseVoice) {
      const micError = await ensureMicrophonePermission();
      if (runId !== sessionRunIdRef.current) return;
      if (micError) {
        canUseVoice = false;
        setErrorMessage(micError.message);
      }
    } else {
      setErrorMessage(
        "Browser speech recognition is unavailable here. Chrome desktop is recommended for voice; you can practice using the text input fallback below."
      );
    }

    voiceModeRef.current = canUseVoice;
    setVoiceModeEnabled(canUseVoice);

    const openingTurn = createTurn("customer", scenario.openingStatement);
    const initialTranscript = [openingTurn];
    transcriptRef.current = initialTranscript;
    setTranscript(initialTranscript);

    speakAndThenListen(scenario.openingStatement, runId, 0);
  }

  function handleSpeakTurn() {
    if (!capabilities.recognitionSupported) {
      setErrorMessage(
        "Speech recognition is unavailable in this browser. Use the text input fallback below."
      );
      return;
    }
    if (
      status === "speaking" ||
      status === "processing" ||
      status === "evaluating" ||
      status === "ended"
    ) {
      return;
    }

    setErrorMessage(null);
    setPendingRetryStatement(null);
    voiceModeRef.current = true;
    setVoiceModeEnabled(true);
    beginListeningRef.current(sessionRunIdRef.current);
  }

  function handleStopListening() {
    if (recognitionHandleRef.current) {
      recognitionHandleRef.current.stop();
      recognitionHandleRef.current = null;
    }
  }

  function handleRetryLastTurn() {
    if (!pendingRetryStatement) return;
    void submitTurnRef.current(
      pendingRetryStatement,
      "voice",
      sessionRunIdRef.current,
      true
    );
  }

  function handleTextSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      status === "idle" ||
      status === "ended" ||
      status === "evaluating" ||
      status === "processing" ||
      status === "speaking"
    ) {
      return;
    }

    const message = textDraft.trim();
    if (!message) {
      setErrorMessage("Enter a response before sending.");
      return;
    }

    setTextDraft("");
    void submitTurnRef.current(message, "text", sessionRunIdRef.current);
  }

  function handleResetToStart() {
    sessionRunIdRef.current += 1;
    isSubmittingTurnRef.current = false;
    isEvaluatingRef.current = false;
    stopActiveAudioAndMic();
    transcriptRef.current = [];
    setTranscript([]);
    setCurrentSpeaker(null);
    setErrorMessage(null);
    setPendingRetryStatement(null);
    setReport(null);
    setEvaluationError(null);
    setTextDraft("");
    setLimitReached(false);
    setStatus("idle");
  }

  const isSessionActive =
    status !== "idle" && status !== "ended" && status !== "evaluating";
  const canSubmitTurn =
    isSessionActive && status !== "processing" && status !== "speaking";

  return (
    <div className="space-y-4">
      <StatusIndicator
        status={status}
        currentSpeaker={currentSpeaker}
        customerName={scenario.customerName}
        voiceModeEnabled={voiceModeEnabled}
        exchangesCount={representativeTurnCount}
        maxExchanges={scenario.maxRepresentativeTurns}
      />

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#ebebeb] bg-[#ffffff] px-4 py-3 text-[13px] leading-5 text-[#c50000]"
        >
          <div>
            <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ee0000]">
              Notice:{" "}
            </span>
            {errorMessage}
          </div>
          {pendingRetryStatement && (
            <button
              type="button"
              onClick={handleRetryLastTurn}
              className="h-8 shrink-0 rounded-[6px] bg-[#171717] px-3 text-[13px] font-medium text-[#ffffff] transition-colors hover:bg-[#333333]"
            >
              Retry Last Turn
            </button>
          )}
        </div>
      )}

      {/* Primary Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#ebebeb] bg-[#ffffff] px-5 py-4">
        <div className="flex flex-wrap items-center gap-2.5">
          {status === "idle" ? (
            <button
              type="button"
              onClick={handleStartSession}
              className="h-9 rounded-[6px] bg-[#171717] px-4 text-[14px] font-medium text-[#ffffff] transition-colors hover:bg-[#333333]"
            >
              Start Voice Session
            </button>
          ) : null}

          {isSessionActive ? (
            <>
              {capabilities.recognitionSupported ? (
                status === "listening" && voiceModeEnabled ? (
                  <button
                    type="button"
                    onClick={handleStopListening}
                    className="h-9 rounded-[6px] border border-[#ebebeb] bg-[#ffffff] px-3.5 text-[14px] font-medium text-[#171717] transition-colors hover:bg-[#fafafa]"
                  >
                    Stop Listening
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSpeakTurn}
                    disabled={!canSubmitTurn}
                    className="h-9 rounded-[6px] bg-[#171717] px-3.5 text-[14px] font-medium text-[#ffffff] transition-colors hover:bg-[#333333] disabled:cursor-not-allowed disabled:bg-[#a1a1a1]"
                  >
                    {voiceModeEnabled ? "Speak Turn" : "Retry Microphone"}
                  </button>
                )
              ) : null}

              <button
                type="button"
                onClick={() => finishSession(false)}
                className="h-9 rounded-[6px] border border-[#ebebeb] bg-[#ffffff] px-3.5 text-[14px] font-medium text-[#ee0000] transition-colors hover:bg-[#fafafa]"
              >
                End Session
              </button>
            </>
          ) : null}

          {status === "ended" ? (
            <button
              type="button"
              onClick={handleStartSession}
              className="h-9 rounded-[6px] bg-[#171717] px-4 text-[14px] font-medium text-[#ffffff] transition-colors hover:bg-[#333333]"
            >
              Practice Again
            </button>
          ) : null}
        </div>

        <p className="font-mono text-[11px] text-[#8f8f8f]">
          {capabilities.recognitionSupported
            ? "Chrome Web Speech (en-IN) · Turn-based"
            : "Voice recognition unavailable · Text fallback"}
        </p>
      </div>

      {/* Text Input Fallback */}
      {isSessionActive && (
        <form
          onSubmit={handleTextSubmit}
          className="rounded-[12px] border border-[#ebebeb] bg-[#ffffff] p-4"
        >
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="text-fallback-input"
              className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#8f8f8f]"
            >
              {voiceModeEnabled
                ? "Text Input Fallback (Optional)"
                : "Text Input Fallback (Active — Not Voice)"}
            </label>
            <span className="font-mono text-[11px] text-[#8f8f8f]">
              Gemini Customer Simulation
            </span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="text-fallback-input"
              type="text"
              value={textDraft}
              onChange={(e) => setTextDraft(e.target.value)}
              disabled={!canSubmitTurn}
              placeholder={
                canSubmitTurn
                  ? `Type your response to ${scenario.customerName}...`
                  : "Wait for current turn to complete..."
              }
              className="h-9 flex-1 rounded-[6px] border border-[#ebebeb] bg-[#ffffff] px-3 text-[14px] text-[#171717] placeholder:text-[#a1a1a1] focus:border-[#171717] focus:outline-none disabled:bg-[#fafafa] disabled:text-[#a1a1a1]"
            />
            <button
              type="submit"
              disabled={!canSubmitTurn || textDraft.trim().length === 0}
              className="h-9 rounded-[6px] border border-[#ebebeb] bg-[#ffffff] px-4 text-[14px] font-medium text-[#171717] transition-colors hover:bg-[#fafafa] disabled:cursor-not-allowed disabled:text-[#a1a1a1]"
            >
              Send Text
            </button>
          </div>
        </form>
      )}

      {(status === "evaluating" || status === "ended") && (
        <SessionReport
          turns={transcript}
          customerName={scenario.customerName}
          scenarioTitle={scenario.title}
          limitReached={limitReached}
          isEvaluating={status === "evaluating"}
          evaluationError={evaluationError}
          report={report}
          onRetryEvaluation={() => void runEvaluation(transcriptRef.current)}
          onReset={handleResetToStart}
        />
      )}

      <Transcript
        turns={transcript}
        interimText={interimText}
        customerName={scenario.customerName}
      />
    </div>
  );
}
