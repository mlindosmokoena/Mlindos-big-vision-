import { useCallback, useEffect, useRef, useState } from "react";
import { VOICE_OPTIONS } from "../constants/modes";
import type { StudyModeId, VoiceId } from "../types/assistant";

export type LiveVoicePhase =
  | "idle"
  | "connecting"
  | "listening"
  | "thinking"
  | "speaking"
  | "muted"
  | "error";

export type LiveEngineType = "live" | "standard";

export interface LiveTranscriptItem {
  id: string;
  role: "user" | "assistant";
  text: string;
  isFinal: boolean;
}

interface UseLiveVoiceOptions {
  voiceId: VoiceId;
  mode: StudyModeId;
  preferredLanguage?: string;
  speechLang?: string;
  onTurnFinalized?: (userText: string, assistantText: string) => void;
}

function makeTurnId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function downsampleFloat32ToInt16Base64(
  input: Float32Array,
  inputSampleRate: number,
  targetSampleRate = 16000
): { base64: string; rms: number } {
  let sumSq = 0;
  for (let i = 0; i < input.length; i++) {
    sumSq += input[i] * input[i];
  }
  const rms = Math.min(1, Math.sqrt(sumSq / Math.max(1, input.length)) * 4.5);

  const ratio = inputSampleRate / targetSampleRate;
  const outputLength = Math.max(1, Math.floor(input.length / ratio));
  const pcm16 = new Int16Array(outputLength);

  for (let i = 0; i < outputLength; i++) {
    const srcIdx = Math.min(input.length - 1, Math.floor(i * ratio));
    const clamped = Math.max(-1, Math.min(1, input[srcIdx]));
    pcm16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }

  const bytes = new Uint8Array(pcm16.buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return { base64: btoa(binary), rms };
}

function base64Pcm24kToFloat32(base64: string): {
  samples: Float32Array;
  rms: number;
} {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const float32 = new Float32Array(sampleCount);
  let sumSq = 0;
  for (let i = 0; i < sampleCount; i++) {
    const val = view.getInt16(i * 2, true) / 32768;
    float32[i] = val;
    sumSq += val * val;
  }
  const rms = Math.min(1, Math.sqrt(sumSq / Math.max(1, sampleCount)) * 3.8);
  return { samples: float32, rms };
}

interface SpeechRecognitionAlt {
  transcript: string;
}
interface SpeechRecognitionRes {
  isFinal: boolean;
  0?: SpeechRecognitionAlt;
}
interface SpeechRecognitionEvt extends Event {
  resultIndex: number;
  results: { length: number; [i: number]: SpeechRecognitionRes };
}
interface SpeechRecognitionLike extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: SpeechRecognitionEvt) => void) | null;
  onerror: ((e: Event & { error?: string }) => void) | null;
  onend: (() => void) | null;
}

export function useLiveVoiceConversation({
  voiceId,
  mode,
  preferredLanguage = "auto",
  speechLang,
  onTurnFinalized,
}: UseLiveVoiceOptions) {
  const [isOpen, setIsOpen] = useState(false);
  const [phase, setPhase] = useState<LiveVoicePhase>("idle");
  const [engine, setEngine] = useState<LiveEngineType>("live");
  const [isMuted, setIsMuted] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<LiveTranscriptItem[]>([]);

  // Mutable refs to prevent stale closures in WebSocket & audio callbacks
  const isOpenRef = useRef(false);
  const phaseRef = useRef<LiveVoicePhase>("idle");
  const engineRef = useRef<LiveEngineType>("live");
  const isMutedRef = useRef(false);
  const voiceIdRef = useRef<VoiceId>(voiceId);
  const modeRef = useRef<StudyModeId>(mode);
  const preferredLanguageRef = useRef<string>(preferredLanguage);
  const speechLangRef = useRef<string | undefined>(speechLang);
  const onTurnFinalizedRef = useRef(onTurnFinalized);

  voiceIdRef.current = voiceId;
  modeRef.current = mode;
  preferredLanguageRef.current = preferredLanguage;
  speechLangRef.current = speechLang;
  onTurnFinalizedRef.current = onTurnFinalized;

  // WebSocket & AudioContext refs (Live Engine)
  const wsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);

  // Fallback SpeechRecognition + Chat + TTS refs (Standard Free Engine)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const fallbackAbortRef = useRef<AbortController | null>(null);
  const fallbackAudioRef = useRef<HTMLAudioElement | null>(null);
  const fallbackHistoryRef = useRef<
    { role: "user" | "assistant"; content: string }[]
  >([]);
  const speechPauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const currentUserTurnIdRef = useRef<string | null>(null);
  const currentAssistantTurnIdRef = useRef<string | null>(null);
  const latestUserTextRef = useRef<string>("");
  const latestAssistantTextRef = useRef<string>("");
  const suppressedTurnRef = useRef(false);

  const setPhaseSafe = useCallback((next: LiveVoicePhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const stopOutputAudio = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // Ignore already stopped buffer source
      }
    }
    activeSourcesRef.current.clear();
    if (outputAudioCtxRef.current) {
      nextStartTimeRef.current = outputAudioCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }

    if (fallbackAudioRef.current) {
      fallbackAudioRef.current.pause();
      fallbackAudioRef.current.currentTime = 0;
      fallbackAudioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const appendOrUpdateTranscript = useCallback(
    (role: "user" | "assistant", text: string, modeType: "append" | "replace", isFinal = false) => {
      const cleaned = text;
      if (!cleaned.trim()) return;

      const refHolder =
        role === "user" ? currentUserTurnIdRef : currentAssistantTurnIdRef;
      const textHolder =
        role === "user" ? latestUserTextRef : latestAssistantTextRef;

      if (!refHolder.current) {
        refHolder.current = makeTurnId();
        textHolder.current = cleaned;
        const newId = refHolder.current;
        setTranscripts((prev) => [
          ...prev,
          { id: newId, role, text: cleaned.trim(), isFinal },
        ]);
      } else {
        const targetId = refHolder.current;
        textHolder.current =
          modeType === "replace" ? cleaned : `${textHolder.current}${cleaned}`;
        const nextDisplay = textHolder.current.trim();
        setTranscripts((prev) =>
          prev.map((item) =>
            item.id === targetId
              ? { ...item, text: nextDisplay, isFinal }
              : item
          )
        );
      }
    },
    []
  );

  const finalizeTurns = useCallback(() => {
    const u = latestUserTextRef.current.trim();
    const a = latestAssistantTextRef.current.trim();
    const uId = currentUserTurnIdRef.current;
    const aId = currentAssistantTurnIdRef.current;

    if (uId || aId) {
      setTranscripts((prev) =>
        prev.map((item) =>
          item.id === uId || item.id === aId ? { ...item, isFinal: true } : item
        )
      );
    }

    if (u && a && onTurnFinalizedRef.current) {
      onTurnFinalizedRef.current(u, a);
    }

    currentUserTurnIdRef.current = null;
    currentAssistantTurnIdRef.current = null;
    latestUserTextRef.current = "";
    latestAssistantTextRef.current = "";
  }, []);

  const cleanupAllAudioAndSockets = useCallback(() => {
    if (speechPauseTimerRef.current) {
      clearTimeout(speechPauseTimerRef.current);
      speechPauseTimerRef.current = null;
    }
    if (fallbackAbortRef.current) {
      fallbackAbortRef.current.abort();
      fallbackAbortRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }

    stopOutputAudio();

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore
      }
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }

    if (mediaStreamRef.current) {
      for (const t of mediaStreamRef.current.getTracks()) {
        t.stop();
      }
      mediaStreamRef.current = null;
    }

    if (inputAudioCtxRef.current) {
      void inputAudioCtxRef.current.close().catch(() => {});
      inputAudioCtxRef.current = null;
    }
    if (outputAudioCtxRef.current) {
      void outputAudioCtxRef.current.close().catch(() => {});
      outputAudioCtxRef.current = null;
    }

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }
    setAudioLevel(0);
  }, [stopOutputAudio]);

  // ---------- STANDARD FREE FALLBACK ENGINE (Speech Recognition + /api/chat/stream + /api/tts) ----------
  const startFallbackListening = useCallback(() => {
    if (!isOpenRef.current || engineRef.current !== "standard") return;
    if (isMutedRef.current) {
      setPhaseSafe("muted");
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;

    if (!Ctor) {
      setErrorMessage(
        "Continuous voice recognition is unavailable in this browser. Try Chrome on Android or tap Mic in chat."
      );
      setPhaseSafe("error");
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }

    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = speechLangRef.current || navigator.language || "en-ZA";

    let finalUtterance = "";

    const submitUtterance = async (spokenText: string) => {
      if (!isOpenRef.current || !spokenText.trim()) return;
      try {
        recognition.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;

      appendOrUpdateTranscript("user", spokenText.trim(), "replace", true);
      setPhaseSafe("thinking");
      setAudioLevel(0.15);

      const controller = new AbortController();
      fallbackAbortRef.current = controller;

      fallbackHistoryRef.current.push({
        role: "user",
        content: spokenText.trim(),
      });

      let reply = "";
      try {
        const res = await fetch("/api/chat/stream", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            mode: modeRef.current,
            preferredLanguage: preferredLanguageRef.current,
            messages: fallbackHistoryRef.current.slice(-12),
          }),
        });

        if (!res.ok || !res.body) {
          throw new Error("Could not get AI response right now.");
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const blocks = buffer.split("\n\n");
          buffer = blocks.pop() ?? "";
          for (const block of blocks) {
            const trimmed = block.trim();
            if (!trimmed.startsWith("data:")) continue;
            try {
              const ev = JSON.parse(trimmed.slice(5).trim()) as {
                type?: string;
                text?: string;
                message?: string;
              };
              if (ev.type === "delta" && ev.text) {
                reply += ev.text;
                appendOrUpdateTranscript("assistant", ev.text, "append", false);
              } else if (ev.type === "error") {
                throw new Error(ev.message || "AI response failed.");
              }
            } catch (e) {
              if (e instanceof Error && !e.message.includes("JSON")) throw e;
            }
          }
        }

        if (!reply.trim() || !isOpenRef.current) return;
        fallbackHistoryRef.current.push({
          role: "assistant",
          content: reply.trim(),
        });

        setPhaseSafe("speaking");
        setAudioLevel(0.6);

        const ttsRes = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            text: reply.trim(),
            voiceId: voiceIdRef.current,
          }),
        });
        const ttsJson = (await ttsRes.json().catch(() => null)) as {
          audioBase64?: string;
        } | null;

        if (!isOpenRef.current) return;

        if (ttsRes.ok && ttsJson?.audioBase64) {
          const audio = new Audio(
            `data:audio/wav;base64,${ttsJson.audioBase64}`
          );
          fallbackAudioRef.current = audio;
          const finishAudioTurn = () => {
            fallbackAudioRef.current = null;
            finalizeTurns();
            if (isOpenRef.current && !isMutedRef.current) {
              startFallbackListening();
            } else if (isOpenRef.current) {
              setPhaseSafe("muted");
            }
          };
          audio.onended = finishAudioTurn;
          audio.onerror = finishAudioTurn;
          try {
            await audio.play();
          } catch {
            fallbackAudioRef.current = null;
            if ("speechSynthesis" in window) {
              const utter = new SpeechSynthesisUtterance(
                reply.replace(/[#*_`$]/g, " ")
              );
              const meta = VOICE_OPTIONS.find((v) => v.id === voiceIdRef.current);
              utter.pitch = meta?.gender === "male" ? 0.88 : 1.08;
              utter.onend = finishAudioTurn;
              utter.onerror = finishAudioTurn;
              window.speechSynthesis.speak(utter);
            } else {
              finishAudioTurn();
            }
          }
        } else if ("speechSynthesis" in window) {
          const utter = new SpeechSynthesisUtterance(
            reply.replace(/[#*_`$]/g, " ")
          );
          const meta = VOICE_OPTIONS.find((v) => v.id === voiceIdRef.current);
          utter.pitch = meta?.gender === "male" ? 0.88 : 1.08;
          utter.onend = () => {
            finalizeTurns();
            if (isOpenRef.current && !isMutedRef.current) {
              startFallbackListening();
            }
          };
          window.speechSynthesis.speak(utter);
        } else {
          finalizeTurns();
          if (isOpenRef.current && !isMutedRef.current) {
            startFallbackListening();
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Voice service encountered an error."
        );
        setPhaseSafe("error");
      }
    };

    recognition.onresult = (event) => {
      if (isMutedRef.current) return;
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const t = res[0]?.transcript ?? "";
        if (res.isFinal) {
          finalUtterance = `${finalUtterance} ${t}`.trim();
        } else {
          interim += t;
        }
      }
      const preview = `${finalUtterance} ${interim}`.trim();
      if (preview) {
        appendOrUpdateTranscript("user", preview, "replace", false);
        setAudioLevel(0.55);
      }

      if (speechPauseTimerRef.current) {
        clearTimeout(speechPauseTimerRef.current);
      }
      if (finalUtterance.trim()) {
        speechPauseTimerRef.current = setTimeout(() => {
          const toSend = finalUtterance.trim();
          finalUtterance = "";
          void submitUtterance(toSend);
        }, 1000);
      }
    };

    recognition.onerror = (event) => {
      if (!isOpenRef.current || isMutedRef.current) return;
      if (event.error === "no-speech" && phaseRef.current === "listening") {
        // Restart quietly on Android when user pauses before speaking
        setTimeout(() => {
          if (
            isOpenRef.current &&
            !isMutedRef.current &&
            phaseRef.current === "listening"
          ) {
            startFallbackListening();
          }
        }, 250);
        return;
      }
      if (event.error === "not-allowed") {
        setErrorMessage("Microphone permission was denied.");
        setPhaseSafe("error");
      }
    };

    recognition.onend = () => {
      if (
        isOpenRef.current &&
        engineRef.current === "standard" &&
        phaseRef.current === "listening" &&
        !isMutedRef.current
      ) {
        setTimeout(() => {
          if (
            isOpenRef.current &&
            engineRef.current === "standard" &&
            phaseRef.current === "listening" &&
            !isMutedRef.current
          ) {
            try {
              recognition.start();
            } catch {
              // Ignore rapid restart race
            }
          }
        }, 200);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setPhaseSafe("listening");
    } catch {
      setErrorMessage("Could not start speech recognition on this device.");
      setPhaseSafe("error");
    }
  }, [appendOrUpdateTranscript, finalizeTurns, setPhaseSafe]);

  const switchToFallbackEngine = useCallback(
    (reason: string) => {
      cleanupAllAudioAndSockets();
      engineRef.current = "standard";
      setEngine("standard");
      setErrorMessage(null);
      setStatusNote(reason);
      startFallbackListening();
    },
    [cleanupAllAudioAndSockets, startFallbackListening]
  );

  // ---------- PRIMARY LIVE AUDIO STREAMING ENGINE (Gemini 4 Live via WebSocket) ----------
  const startLiveSession = useCallback(
    async (overrideVoice?: VoiceId) => {
      const targetVoice = overrideVoice ?? voiceIdRef.current;
      cleanupAllAudioAndSockets();

      isOpenRef.current = true;
      setIsOpen(true);
      setIsMuted(false);
      isMutedRef.current = false;
      setErrorMessage(null);
      setStatusNote(null);
      engineRef.current = "live";
      setEngine("live");
      setPhaseSafe("connecting");

      if (!navigator.mediaDevices?.getUserMedia) {
        switchToFallbackEngine(
          "Using free-tier Speech Recognition + Voice Synthesis mode on this browser."
        );
        return;
      }

      try {
        // Create AudioContexts synchronously inside the tap gesture before awaiting getUserMedia
        // so mobile browsers (Android Chrome / iOS) allow spoken audio playback.
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;

        const createCtx = (preferredRate: number) => {
          try {
            return new AudioCtx({ sampleRate: preferredRate });
          } catch {
            return new AudioCtx();
          }
        };

        const inputCtx = createCtx(16000);
        const outputCtx = createCtx(24000);
        if (inputCtx.state === "suspended") void inputCtx.resume();
        if (outputCtx.state === "suspended") void outputCtx.resume();
        inputAudioCtxRef.current = inputCtx;
        outputAudioCtxRef.current = outputCtx;
        nextStartTimeRef.current = outputCtx.currentTime;

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        if (!isOpenRef.current) {
          for (const t of stream.getTracks()) t.stop();
          return;
        }
        mediaStreamRef.current = stream;
        if (inputCtx.state === "suspended") await inputCtx.resume();
        if (outputCtx.state === "suspended") await outputCtx.resume();

        const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
        const wsUrl = `${proto}//${window.location.host}/api/live-voice?voiceId=${encodeURIComponent(
          targetVoice
        )}&mode=${encodeURIComponent(modeRef.current)}&lang=${encodeURIComponent(
          preferredLanguageRef.current
        )}`;
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        let opened = false;

        ws.onmessage = (ev) => {
          if (!isOpenRef.current) return;
          try {
            const msg = JSON.parse(ev.data as string) as {
              type?: string;
              data?: string;
              text?: string;
              message?: string;
              status?: number;
            };

            if (msg.type === "ready") {
              opened = true;
              setPhaseSafe(isMutedRef.current ? "muted" : "listening");
              setStatusNote(null);

              // Attach mic PCM processor once ready
              const source = inputCtx.createMediaStreamSource(stream);
              const processor = inputCtx.createScriptProcessor(4096, 1, 1);
              processorRef.current = processor;

              processor.onaudioprocess = (audioEv) => {
                if (
                  !isOpenRef.current ||
                  isMutedRef.current ||
                  ws.readyState !== WebSocket.OPEN
                ) {
                  return;
                }
                const ch = audioEv.inputBuffer.getChannelData(0);
                const { base64, rms } = downsampleFloat32ToInt16Base64(
                  ch,
                  inputCtx.sampleRate,
                  16000
                );
                if (phaseRef.current === "listening") {
                  setAudioLevel(rms);
                }
                ws.send(JSON.stringify({ type: "audio", data: base64 }));
              };

              source.connect(processor);
              processor.connect(inputCtx.destination);
            } else if (msg.type === "inputTranscript" && msg.text) {
              suppressedTurnRef.current = false;
              appendOrUpdateTranscript("user", msg.text, "append", false);
              if (phaseRef.current !== "speaking") {
                setPhaseSafe("listening");
              }
            } else if (msg.type === "outputTranscript" && msg.text) {
              if (suppressedTurnRef.current) return;
              appendOrUpdateTranscript("assistant", msg.text, "append", false);
            } else if (msg.type === "audio" && msg.data) {
              if (suppressedTurnRef.current) return;
              setPhaseSafe("speaking");
              const { samples, rms } = base64Pcm24kToFloat32(msg.data);
              setAudioLevel(Math.max(0.2, rms));

              const outCtx = outputAudioCtxRef.current;
              if (outCtx && samples.length > 0) {
                if (outCtx.state === "suspended") {
                  void outCtx.resume();
                }
                const buffer = outCtx.createBuffer(1, samples.length, 24000);
                buffer.getChannelData(0).set(samples);
                const node = outCtx.createBufferSource();
                node.buffer = buffer;
                node.connect(outCtx.destination);

                const startAt = Math.max(
                  outCtx.currentTime,
                  nextStartTimeRef.current
                );
                node.start(startAt);
                nextStartTimeRef.current = startAt + buffer.duration;
                activeSourcesRef.current.add(node);

                node.onended = () => {
                  activeSourcesRef.current.delete(node);
                  if (
                    activeSourcesRef.current.size === 0 &&
                    isOpenRef.current &&
                    phaseRef.current === "speaking"
                  ) {
                    setAudioLevel(0.08);
                    setPhaseSafe(isMutedRef.current ? "muted" : "listening");
                  }
                };
              }
            } else if (msg.type === "interrupted") {
              suppressedTurnRef.current = false;
              stopOutputAudio();
              finalizeTurns();
              setPhaseSafe(isMutedRef.current ? "muted" : "listening");
            } else if (msg.type === "turnComplete") {
              suppressedTurnRef.current = false;
              finalizeTurns();
              if (
                activeSourcesRef.current.size === 0 &&
                phaseRef.current !== "speaking"
              ) {
                setPhaseSafe(isMutedRef.current ? "muted" : "listening");
              }
            } else if (msg.type === "error") {
              if (!opened) {
                switchToFallbackEngine(
                  "Live audio stream is busy on the free tier; switched seamlessly to Speech + TTS conversation."
                );
              } else {
                setErrorMessage(
                  msg.message || "Live voice session was interrupted."
                );
              }
            }
          } catch {
            // Ignore malformed socket frame
          }
        };

        ws.onerror = () => {
          if (!opened && isOpenRef.current) {
            switchToFallbackEngine(
              "Using free-tier Speech Recognition + Voice Synthesis conversation."
            );
          }
        };

        ws.onclose = () => {
          if (!opened && isOpenRef.current && engineRef.current === "live") {
            switchToFallbackEngine(
              "Using free-tier Speech Recognition + Voice Synthesis conversation."
            );
          }
        };
      } catch (err) {
        const isDenied =
          err instanceof Error && err.name === "NotAllowedError";
        if (isDenied) {
          cleanupAllAudioAndSockets();
          setErrorMessage(
            "Microphone access was blocked. Allow microphone permission on Android/browser settings to talk."
          );
          setPhaseSafe("error");
        } else {
          switchToFallbackEngine(
            "Switched to Speech Recognition + TTS voice conversation."
          );
        }
      }
    },
    [
      appendOrUpdateTranscript,
      cleanupAllAudioAndSockets,
      finalizeTurns,
      setPhaseSafe,
      stopOutputAudio,
      switchToFallbackEngine,
    ]
  );

  const openLiveVoice = useCallback(() => {
    setTranscripts([]);
    fallbackHistoryRef.current = [];
    currentUserTurnIdRef.current = null;
    currentAssistantTurnIdRef.current = null;
    latestUserTextRef.current = "";
    latestAssistantTextRef.current = "";
    void startLiveSession();
  }, [startLiveSession]);

  const endConversation = useCallback(() => {
    isOpenRef.current = false;
    finalizeTurns();
    cleanupAllAudioAndSockets();
    setPhaseSafe("idle");
    setIsOpen(false);
    setErrorMessage(null);
    setStatusNote(null);
  }, [cleanupAllAudioAndSockets, finalizeTurns, setPhaseSafe]);

  const toggleMute = useCallback(() => {
    const next = !isMutedRef.current;
    isMutedRef.current = next;
    setIsMuted(next);

    if (next) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore
        }
      }
      if (phaseRef.current === "listening") {
        setPhaseSafe("muted");
        setAudioLevel(0);
      }
    } else {
      if (engineRef.current === "standard" && phaseRef.current !== "speaking") {
        startFallbackListening();
      } else if (phaseRef.current === "muted") {
        setPhaseSafe("listening");
      }
    }
  }, [setPhaseSafe, startFallbackListening]);

  const interruptAi = useCallback(() => {
    suppressedTurnRef.current = true;
    setTimeout(() => {
      suppressedTurnRef.current = false;
    }, 900);
    stopOutputAudio();
    if (fallbackAbortRef.current) {
      fallbackAbortRef.current.abort();
      fallbackAbortRef.current = null;
    }
    finalizeTurns();
    if (isMutedRef.current) {
      isMutedRef.current = false;
      setIsMuted(false);
    }
    if (engineRef.current === "standard") {
      startFallbackListening();
    } else {
      setPhaseSafe("listening");
      setAudioLevel(0.1);
    }
  }, [finalizeTurns, setPhaseSafe, startFallbackListening, stopOutputAudio]);

  const changeVoice = useCallback(
    (nextVoiceId: VoiceId) => {
      voiceIdRef.current = nextVoiceId;
      if (isOpenRef.current && engineRef.current === "live") {
        void startLiveSession(nextVoiceId);
      }
    },
    [startLiveSession]
  );

  const sendTextMessage = useCallback(
    async (text: string) => {
      const cleaned = text.trim();
      if (!cleaned || !isOpenRef.current) return;

      if (engineRef.current === "live" && wsRef.current?.readyState === WebSocket.OPEN) {
        stopOutputAudio();
        appendOrUpdateTranscript("user", cleaned, "replace", true);
        setPhaseSafe("thinking");
        wsRef.current.send(JSON.stringify({ type: "text", text: cleaned }));
        return;
      }

      // Standard fallback typed turn with spoken TTS playback
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore
        }
        recognitionRef.current = null;
      }
      stopOutputAudio();
      appendOrUpdateTranscript("user", cleaned, "replace", true);
      setPhaseSafe("thinking");
      setAudioLevel(0.15);

      const controller = new AbortController();
      fallbackAbortRef.current = controller;
      fallbackHistoryRef.current.push({ role: "user", content: cleaned });

      let reply = "";
      try {
        const res = await fetch("/api/chat/stream", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            mode: modeRef.current,
            preferredLanguage: preferredLanguageRef.current,
            messages: fallbackHistoryRef.current.slice(-12),
          }),
        });
        if (!res.ok || !res.body) throw new Error("Could not get AI response right now.");

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const blocks = buffer.split("\n\n");
          buffer = blocks.pop() ?? "";
          for (const block of blocks) {
            const trimmed = block.trim();
            if (!trimmed.startsWith("data:")) continue;
            try {
              const ev = JSON.parse(trimmed.slice(5).trim()) as {
                type?: string;
                text?: string;
                message?: string;
              };
              if (ev.type === "delta" && ev.text) {
                reply += ev.text;
                appendOrUpdateTranscript("assistant", ev.text, "append", false);
              } else if (ev.type === "error") {
                throw new Error(ev.message || "AI response failed.");
              }
            } catch (e) {
              if (e instanceof Error && !e.message.includes("JSON")) throw e;
            }
          }
        }

        if (!reply.trim() || !isOpenRef.current) return;
        fallbackHistoryRef.current.push({ role: "assistant", content: reply.trim() });
        setPhaseSafe("speaking");
        setAudioLevel(0.6);

        const ttsRes = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            text: reply.trim(),
            voiceId: voiceIdRef.current,
          }),
        });
        const ttsJson = (await ttsRes.json().catch(() => null)) as {
          audioBase64?: string;
        } | null;

        const finishTurn = () => {
          fallbackAudioRef.current = null;
          finalizeTurns();
          if (isOpenRef.current && !isMutedRef.current && engineRef.current === "standard") {
            startFallbackListening();
          } else if (isOpenRef.current) {
            setPhaseSafe(isMutedRef.current ? "muted" : "listening");
          }
        };

        if (ttsRes.ok && ttsJson?.audioBase64) {
          const audio = new Audio(`data:audio/wav;base64,${ttsJson.audioBase64}`);
          fallbackAudioRef.current = audio;
          audio.onended = finishTurn;
          audio.onerror = finishTurn;
          await audio.play().catch(finishTurn);
        } else {
          finishTurn();
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setErrorMessage(err instanceof Error ? err.message : "Voice service encountered an error.");
        setPhaseSafe("error");
      }
    },
    [appendOrUpdateTranscript, finalizeTurns, setPhaseSafe, startFallbackListening, stopOutputAudio]
  );

  useEffect(() => {
    return () => {
      isOpenRef.current = false;
      cleanupAllAudioAndSockets();
    };
  }, [cleanupAllAudioAndSockets]);

  return {
    isOpen,
    phase,
    engine,
    isMuted,
    audioLevel,
    statusNote,
    errorMessage,
    transcripts,
    openLiveVoice,
    endConversation,
    toggleMute,
    interruptAi,
    changeVoice,
    sendTextMessage,
  };
}
