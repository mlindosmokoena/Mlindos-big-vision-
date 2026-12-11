import { useCallback, useEffect, useRef, useState } from "react";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export type VoiceInputState = "idle" | "listening" | "recording" | "transcribing";

interface UseVoiceInputOptions {
  onTranscript: (text: string) => void;
  getBaseText: () => string;
  lang?: string;
}

export function useVoiceInput({ onTranscript, getBaseText, lang }: UseVoiceInputOptions) {
  const [state, setState] = useState<VoiceInputState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [interimHint, setInterimHint] = useState<string>("");
  const langRef = useRef(lang);
  langRef.current = lang;

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const baseTextRef = useRef<string>("");
  const finalBufferRef = useRef<string>("");
  const stateRef = useRef<VoiceInputState>("idle");

  const updateState = useCallback((next: VoiceInputState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const cleanupMedia = useCallback(() => {
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
  }, []);

  const startMediaFallback = useCallback(async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Microphone recording is not supported in this browser.");
      updateState("idle");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeCandidates = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
        "audio/ogg",
      ];
      const supportedMime =
        mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? "";

      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const mimeType = recorder.mimeType || supportedMime || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mimeType });
        cleanupMedia();

        if (blob.size < 400) {
          updateState("idle");
          return;
        }

        updateState("transcribing");
        try {
          const base64Audio = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const result = String(reader.result ?? "");
              resolve(result.split(",")[1] ?? "");
            };
            reader.onerror = () => reject(new Error("Could not process audio."));
            reader.readAsDataURL(blob);
          });

          const response = await fetch("/api/transcribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              audioBase64: base64Audio,
              mimeType: mimeType.split(";")[0],
            }),
          });

          const data = (await response.json()) as {
            transcript?: string;
            error?: string;
          };

          if (!response.ok) {
            throw new Error(data.error || "Voice transcription failed.");
          }

          const transcript = (data.transcript ?? "").trim();
          if (transcript) {
            const prefix = baseTextRef.current.trim();
            onTranscript(prefix ? `${prefix} ${transcript}` : transcript);
          } else {
            setError("No speech detected. Try speaking closer to the microphone.");
          }
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not transcribe voice recording."
          );
        } finally {
          updateState("idle");
          setInterimHint("");
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      updateState("recording");
    } catch (err) {
      cleanupMedia();
      updateState("idle");
      const message =
        err instanceof Error && err.name === "NotAllowedError"
          ? "Microphone access was blocked. Allow microphone permission in your browser settings."
          : "Could not start the microphone on this device.";
      setError(message);
    }
  }, [cleanupMedia, onTranscript, updateState]);

  const startListening = useCallback(() => {
    setError(null);
    setInterimHint("");
    baseTextRef.current = getBaseText();
    finalBufferRef.current = "";

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      void startMediaFallback();
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = langRef.current || navigator.language || "en-ZA";

      recognition.onresult = (event) => {
        let interim = "";
        let finalized = finalBufferRef.current;

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript ?? "";
          if (result.isFinal) {
            finalized = `${finalized} ${text}`.trim();
          } else {
            interim += text;
          }
        }

        finalBufferRef.current = finalized;
        setInterimHint(interim.trim());

        const combinedSpeech = `${finalized} ${interim}`.trim();
        const base = baseTextRef.current.trim();
        if (combinedSpeech) {
          onTranscript(base ? `${base} ${combinedSpeech}` : combinedSpeech);
        }
      };

      recognition.onerror = (event) => {
        recognitionRef.current = null;
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          updateState("idle");
          setInterimHint("");
          setError(
            "Microphone permission denied. Please allow microphone access to dictate."
          );
          return;
        }
        if (event.error === "no-speech") {
          updateState("idle");
          setInterimHint("");
          return;
        }
        // Seamless fallback to MediaRecorder + Gemini 3.5 Transcribe
        void startMediaFallback();
      };

      recognition.onend = () => {
        if (stateRef.current === "listening") {
          updateState("idle");
          setInterimHint("");
        }
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
      updateState("listening");
    } catch {
      void startMediaFallback();
    }
  }, [getBaseText, onTranscript, startMediaFallback, updateState]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
      updateState("idle");
      setInterimHint("");
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  }, [updateState]);

  const toggleListening = useCallback(() => {
    if (stateRef.current === "listening" || stateRef.current === "recording") {
      stopListening();
    } else if (stateRef.current === "idle") {
      startListening();
    }
  }, [startListening, stopListening]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore cleanup errors
        }
      }
      cleanupMedia();
    };
  }, [cleanupMedia]);

  return {
    voiceState: state,
    voiceError: error,
    clearVoiceError: () => setError(null),
    interimHint,
    toggleListening,
    stopListening,
  };
}
