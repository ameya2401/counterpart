"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { getMockCustomerReply } from "@/lib/mock-customer";
import { DEFAULT_RECOGNITION_LANG, RENEWAL_SCENARIO } from "@/lib/scenario";
import {
  ensureMicrophonePermission,
  getSpeechCapabilities,
  speakCustomerResponse,
  startRecognitionTurn,
  stopAllSpeechSynthesis,
  type RecognitionHandle,
} from "@/lib/speech";
import type {
  InputMethod,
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

export function VoiceSession() {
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
  const [voiceModeEnabled, setVoiceModeEnabled] = useState(false);
  const [textDraft, setTextDraft] = useState("");
  const [limitReached, setLimitReached] = useState(false);

  const sessionRunIdRef = useRef(0);
  const isSubmittingTurnRef = useRef(false);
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
    return () => {
      sessionRunIdRef.current += 1;
      stopActiveAudioAndMic();
    };
  }, [stopActiveAudioAndMic]);

  const representativeTurnCount = transcript.filter(
    (turn) => turn.speaker === "representative"
  ).length;

  const finishSession = useCallback(
    (reachedLimit: boolean) => {
      sessionRunIdRef.current += 1;
      isSubmittingTurnRef.current = false;
      stopActiveAudioAndMic();
      setCurrentSpeaker(null);
      setLimitReached(reachedLimit);
      setStatus("ended");
    },
    [stopActiveAudioAndMic]
  );

  const beginListeningRef = useRef<(runId: number) => void>(() => {});
  const submitTurnRef = useRef<
    (text: string, method: InputMethod, runId: number) => Promise<void>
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
        onError: (speechErr) => {
          if (runId !== sessionRunIdRef.current) return;
          setErrorMessage(speechErr.message);
        },
        onEnd: () => {
          cancelSpeechRef.current = null;
          if (runId !== sessionRunIdRef.current) return;

          if (repTurnsSoFar >= RENEWAL_SCENARIO.maxRepresentativeTurns) {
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
    [finishSession]
  );

  useEffect(() => {
    submitTurnRef.current = async (
      rawText: string,
      method: InputMethod,
      runId: number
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

      const repTurn = createTurn("representative", cleaned, method);
      const nextTranscript = [...transcriptRef.current, repTurn];
      transcriptRef.current = nextTranscript;
      setTranscript(nextTranscript);

      const repCount = nextTranscript.filter(
        (t) => t.speaker === "representative"
      ).length;

      setStatus("processing");
      setCurrentSpeaker("customer");

      try {
        const reply = await getMockCustomerReply(nextTranscript, cleaned);
        if (runId !== sessionRunIdRef.current) return;

        const customerTurn = createTurn("customer", reply);
        const withCustomerReply = [...transcriptRef.current, customerTurn];
        transcriptRef.current = withCustomerReply;
        setTranscript(withCustomerReply);

        isSubmittingTurnRef.current = false;
        speakAndThenListen(reply, runId, repCount);
      } catch {
        if (runId !== sessionRunIdRef.current) return;
        isSubmittingTurnRef.current = false;
        setCurrentSpeaker("representative");
        setStatus("error");
        setErrorMessage(
          "Could not generate customer response. Your turn is preserved—please try again."
        );
      }
    };
  }, [speakAndThenListen]);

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
    setLimitReached(false);
    setErrorMessage(null);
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

    const openingTurn = createTurn("customer", RENEWAL_SCENARIO.openingStatement);
    const initialTranscript = [openingTurn];
    transcriptRef.current = initialTranscript;
    setTranscript(initialTranscript);

    speakAndThenListen(RENEWAL_SCENARIO.openingStatement, runId, 0);
  }

  function handleSpeakTurn() {
    if (!capabilities.recognitionSupported) {
      setErrorMessage(
        "Speech recognition is unavailable in this browser. Use the text input fallback below."
      );
      return;
    }
    if (status === "speaking" || status === "processing" || status === "ended") {
      return;
    }

    setErrorMessage(null);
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

  function handleTextSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "idle" || status === "ended" || status === "processing" || status === "speaking") {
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
    stopActiveAudioAndMic();
    transcriptRef.current = [];
    setTranscript([]);
    setCurrentSpeaker(null);
    setErrorMessage(null);
    setTextDraft("");
    setLimitReached(false);
    setStatus("idle");
  }

  const isSessionActive = status !== "idle" && status !== "ended";
  const canSubmitTurn =
    isSessionActive && status !== "processing" && status !== "speaking";

  return (
    <div className="space-y-4">
      <StatusIndicator
        status={status}
        currentSpeaker={currentSpeaker}
        voiceModeEnabled={voiceModeEnabled}
        exchangesCount={representativeTurnCount}
        maxExchanges={RENEWAL_SCENARIO.maxRepresentativeTurns}
      />

      {errorMessage && (
        <div
          role="alert"
          className="rounded-[12px] border border-[#ebebeb] bg-[#ffffff] px-4 py-3 text-[13px] leading-5 text-[#c50000]"
        >
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#ee0000]">
            Notice:{" "}
          </span>
          {errorMessage}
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

      {/* Text Input Fallback (always honest, clearly labeled) */}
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
              Mock Customer (Phase 1)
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
                  ? "Type your response to Neha..."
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

      {status === "ended" && (
        <SessionReport
          turns={transcript}
          customerName={RENEWAL_SCENARIO.customerName}
          limitReached={limitReached}
          onReset={handleResetToStart}
        />
      )}

      <Transcript
        turns={transcript}
        interimText={interimText}
        customerName={RENEWAL_SCENARIO.customerName}
      />
    </div>
  );
}
