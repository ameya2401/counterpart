import { DEFAULT_RECOGNITION_LANG } from "./scenario";
import type { CustomerGender, SpeechCapabilities, SpeechError } from "./types";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string;
  readonly message?: string;
}

interface SpeechRecognitionInstanceLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: ((this: SpeechRecognitionInstanceLike, ev: Event) => unknown) | null;
  onresult:
    | ((this: SpeechRecognitionInstanceLike, ev: SpeechRecognitionEventLike) => unknown)
    | null;
  onerror:
    | ((this: SpeechRecognitionInstanceLike, ev: SpeechRecognitionErrorEventLike) => unknown)
    | null;
  onend: ((this: SpeechRecognitionInstanceLike, ev: Event) => unknown) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstanceLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

function getRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") {
    return null;
  }
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

export function getSpeechCapabilities(): SpeechCapabilities {
  if (typeof window === "undefined") {
    return { recognitionSupported: false, synthesisSupported: false };
  }

  return {
    recognitionSupported: getRecognitionConstructor() !== null,
    synthesisSupported:
      "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined",
  };
}

/**
 * Requests microphone permission upfront via getUserMedia and immediately stops
 * the stream tracks so Web Speech API can exclusively acquire the microphone.
 */
export async function ensureMicrophonePermission(): Promise<SpeechError | null> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    return null;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    return null;
  } catch (err) {
    const errorName = err instanceof DOMException ? err.name : "";
    if (errorName === "NotAllowedError" || errorName === "SecurityError") {
      return {
        code: "permission-denied",
        message:
          "Microphone access was denied. Allow microphone access in Chrome site settings or continue using the text input fallback below.",
      };
    }
    if (errorName === "NotFoundError" || errorName === "DevicesNotFoundError") {
      return {
        code: "no-microphone",
        message:
          "No active microphone was found. Connect a microphone or continue using the text input fallback below.",
      };
    }
    return {
      code: "unknown",
      message:
        "Could not access the microphone. Check your audio device settings or use the text input fallback below.",
    };
  }
}

export function mapRecognitionError(errorCode: string): SpeechError {
  switch (errorCode) {
    case "not-allowed":
    case "service-not-allowed":
      return {
        code: "permission-denied",
        message:
          "Microphone permission is blocked. Enable microphone access in Chrome or use the text input fallback below.",
      };
    case "audio-capture":
      return {
        code: "no-microphone",
        message:
          "No working microphone was detected. Check your input device or use the text input fallback.",
      };
    case "no-speech":
      return {
        code: "no-speech",
        message: "No speech was detected. Click Speak Turn to try again, or type your response.",
      };
    case "network":
      return {
        code: "network",
        message:
          "Browser speech recognition encountered a network error. Try speaking again or use the text input fallback.",
      };
    case "aborted":
      return {
        code: "aborted",
        message: "Speech recognition stopped.",
      };
    default:
      return {
        code: "unknown",
        message: `Speech recognition error (${errorCode || "unknown"}). You can retry or use the text input fallback.`,
      };
  }
}

export interface RecognitionTurnHandlers {
  lang?: string;
  onStart?: () => void;
  onInterim?: (text: string) => void;
  onFinal: (text: string) => void;
  onError: (error: SpeechError) => void;
  onEnd?: () => void;
}

export interface RecognitionHandle {
  stop: () => void;
  abort: () => void;
}

/**
 * Starts a single turn-based SpeechRecognition session (continuous=false).
 * Ensures final text is emitted at most once per recognition run and blocks
 * starting while browser speechSynthesis is actively speaking.
 */
export function startRecognitionTurn(
  handlers: RecognitionTurnHandlers
): RecognitionHandle | null {
  const RecognitionCtor = getRecognitionConstructor();
  if (!RecognitionCtor) {
    handlers.onError({
      code: "unsupported",
      message:
        "Speech recognition is not supported in this browser. Use Chrome desktop for voice, or type your response below.",
    });
    return null;
  }

  if (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    window.speechSynthesis.speaking
  ) {
    handlers.onError({
      code: "aborted",
      message: "Waiting for customer playback to finish before listening.",
    });
    return null;
  }

  const recognition = new RecognitionCtor();
  recognition.lang = handlers.lang ?? DEFAULT_RECOGNITION_LANG;
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  let settled = false;
  let manuallyAborted = false;
  let accumulatedFinal = "";
  let lastInterim = "";

  recognition.onstart = () => {
    handlers.onStart?.();
  };

  recognition.onresult = (event) => {
    if (settled) return;

    let finalFull = "";
    let interimFull = "";
    for (let i = 0; i < event.results.length; i += 1) {
      const result = event.results[i];
      const transcriptPart = result[0]?.transcript ?? "";
      if (result.isFinal) {
        finalFull = `${finalFull} ${transcriptPart}`.trim();
      } else {
        interimFull = `${interimFull} ${transcriptPart}`.trim();
      }
    }

    accumulatedFinal = finalFull;
    const combinedInterim = `${finalFull} ${interimFull}`.trim();
    lastInterim = combinedInterim;
    if (combinedInterim) {
      handlers.onInterim?.(combinedInterim);
    }

    if (accumulatedFinal) {
      settled = true;
      handlers.onFinal(accumulatedFinal);
      try {
        recognition.stop();
      } catch {
        // Ignore if already stopping.
      }
    }
  };

  recognition.onerror = (event) => {
    if (settled || manuallyAborted) return;
    settled = true;
    handlers.onError(mapRecognitionError(event.error));
  };

  recognition.onend = () => {
    if (!settled && !manuallyAborted) {
      const fallbackText = (accumulatedFinal || lastInterim).trim();
      if (fallbackText) {
        settled = true;
        handlers.onFinal(fallbackText);
      } else {
        settled = true;
        handlers.onError({
          code: "no-speech",
          message:
            "Nothing was captured. Click Speak Turn to try again or use the text input fallback.",
        });
      }
    }
    handlers.onEnd?.();
  };

  try {
    recognition.start();
  } catch {
    settled = true;
    handlers.onError({
      code: "unknown",
      message: "Unable to start speech recognition. Try again or type your response.",
    });
    return null;
  }

  return {
    stop: () => {
      manuallyAborted = true;
      settled = true;
      try {
        recognition.stop();
      } catch {
        // Ignore stop errors if recognition already ended.
      }
    },
    abort: () => {
      manuallyAborted = true;
      settled = true;
      try {
        recognition.abort();
      } catch {
        // Ignore abort errors if recognition already ended.
      }
    },
  };
}

const FEMALE_VOICE_HINTS = [
  "neerja",
  "heera",
  "lekha",
  "veena",
  "raveena",
  "priya",
  "swara",
  "aditi",
  "kajal",
  "zira",
  "aria",
  "jenny",
  "samantha",
  "victoria",
  "karen",
  "female",
];

const MALE_VOICE_HINTS = [
  "ravi",
  "prabhat",
  "madhur",
  "arjun",
  "hemant",
  "david",
  "mark",
  "guy",
  "ryan",
  "andrew",
  "george",
  "daniel",
  "alex",
  "male",
];

function isLikelyFemaleVoice(voice: SpeechSynthesisVoice): boolean {
  const name = voice.name.toLowerCase();
  return FEMALE_VOICE_HINTS.some((hint) => name.includes(hint));
}

function isLikelyMaleVoice(voice: SpeechSynthesisVoice): boolean {
  const name = voice.name.toLowerCase();
  return (
    !isLikelyFemaleVoice(voice) &&
    MALE_VOICE_HINTS.some((hint) => name.includes(hint))
  );
}

function pickPreferredVoice(
  voices: SpeechSynthesisVoice[],
  voiceGender: CustomerGender = "female"
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;

  const isEnIn = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().startsWith("en-in");
  const isEn = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().startsWith("en");

  if (voiceGender === "male") {
    return (
      voices.find((v) => isEnIn(v) && isLikelyMaleVoice(v) && v.localService) ??
      voices.find((v) => isEnIn(v) && isLikelyMaleVoice(v)) ??
      voices.find((v) => isEn(v) && isLikelyMaleVoice(v) && v.localService) ??
      voices.find((v) => isEn(v) && isLikelyMaleVoice(v)) ??
      voices.find((v) => isEnIn(v) && !isLikelyFemaleVoice(v)) ??
      voices.find((v) => isEn(v) && !isLikelyFemaleVoice(v)) ??
      voices.find((v) => isEnIn(v)) ??
      voices.find((v) => isEn(v)) ??
      voices[0] ??
      null
    );
  }

  const jennyVoice =
    voices.find((v) => v.name.toLowerCase().includes("jenny") && v.localService) ??
    voices.find((v) => v.name.toLowerCase().includes("jenny"));
  if (jennyVoice) return jennyVoice;

  return (
    voices.find((v) => isEnIn(v) && isLikelyFemaleVoice(v) && v.localService) ??
    voices.find((v) => isEnIn(v) && isLikelyFemaleVoice(v)) ??
    voices.find((v) => isEn(v) && isLikelyFemaleVoice(v)) ??
    voices.find((v) => isEnIn(v) && v.localService) ??
    voices.find((v) => isEnIn(v)) ??
    voices.find((v) => isEn(v)) ??
    voices[0] ??
    null
  );
}

/**
 * Normalizes currency symbols, dashes, and shorthand so browser TTS
 * pronounces customer lines accurately without changing the displayed transcript.
 */
function normalizeTextForSpeech(text: string): string {
  return text
    .replace(/₹\s*([\d,]+(?:\.\d+)?(?:\s*(?:lakh|lakhs|crore|crores))?)/gi, "$1 rupees")
    .replace(/₹/g, "rupees ")
    .replace(/\s*[—–]\s*/g, ", ")
    .replace(/\s*\/\s*(policy\s+year|year|day|month)/gi, " per $1")
    .replace(/[*_`#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export interface SpeakOptions {
  text: string;
  voiceGender?: CustomerGender;
  rate?: number;
  onStart?: () => void;
  onEnd: () => void;
  onError?: (error: SpeechError) => void;
}

/**
 * Speaks customer text via window.speechSynthesis and invokes onEnd once playback
 * completes so the caller can safely resume microphone listening.
 */
export function speakCustomerResponse(options: SpeakOptions): () => void {
  if (
    typeof window === "undefined" ||
    !("speechSynthesis" in window) ||
    typeof SpeechSynthesisUtterance === "undefined"
  ) {
    options.onEnd();
    return () => {};
  }

  const synth = window.speechSynthesis;
  let cancelled = false;
  let finished = false;

  const finishOnce = () => {
    if (finished || cancelled) return;
    finished = true;
    options.onEnd();
  };

  try {
    // Clear any stalled/queued utterances before speaking the latest turn.
    synth.cancel();

    const spokenText = normalizeTextForSpeech(options.text);
    const utterance = new SpeechSynthesisUtterance(spokenText);
    const preferredVoice = pickPreferredVoice(
      synth.getVoices(),
      options.voiceGender ?? "female"
    );
    utterance.lang = preferredVoice ? preferredVoice.lang : DEFAULT_RECOGNITION_LANG;
    utterance.rate = options.rate ?? 1.3;
    utterance.pitch = 1.0;

    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    utterance.onstart = () => {
      if (!cancelled) {
        options.onStart?.();
      }
    };

    utterance.onend = () => {
      finishOnce();
    };

    utterance.onerror = (event) => {
      if (cancelled) return;
      if (event.error !== "interrupted" && event.error !== "canceled") {
        options.onError?.({
          code: "synthesis-failed",
          message: "Speech playback failed, but the response is shown in the transcript.",
        });
      }
      finishOnce();
    };

    synth.speak(utterance);
  } catch {
    options.onError?.({
      code: "synthesis-failed",
      message: "Could not play audio response. Continue reading from the transcript.",
    });
    finishOnce();
  }

  return () => {
    cancelled = true;
    finished = true;
    try {
      synth.cancel();
    } catch {
      // Ignore cancel errors during cleanup.
    }
  };
}

export function warmUpSpeechVoices(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.getVoices();
    } catch {
      // Ignore voice warm-up errors.
    }
  }
}

export function stopAllSpeechSynthesis(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cleanup errors.
    }
  }
}
