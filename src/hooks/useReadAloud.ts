import { useCallback, useEffect, useRef, useState } from "react";
import { VOICE_OPTIONS } from "../constants/modes";
import type { VoiceId } from "../types/assistant";

export type ReadAloudStatus = "idle" | "loading" | "playing";

interface UseReadAloudOptions {
  voiceId: VoiceId;
  playbackRate: number;
}

export function useReadAloud({ voiceId, playbackRate }: UseReadAloudOptions) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [status, setStatus] = useState<ReadAloudStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cacheRef = useRef<Map<string, string>>(new Map());
  const abortRef = useRef<AbortController | null>(null);

  const stop = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setActiveId(null);
    setStatus("idle");
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  const speakWithBrowserFallback = useCallback(
    (id: string, text: string, selectedVoiceId: VoiceId) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setError("Read-aloud is unavailable right now.");
        setActiveId(null);
        setStatus("idle");
        return;
      }

      const plain = text
        .replace(/```[\s\S]*?```/g, " Code block. ")
        .replace(/[#*_`$]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      const voiceMeta = VOICE_OPTIONS.find((v) => v.id === selectedVoiceId);
      const utterance = new SpeechSynthesisUtterance(plain);
      utterance.rate = playbackRate;
      utterance.pitch = voiceMeta?.gender === "male" ? 0.88 : 1.08;

      const availableVoices = window.speechSynthesis.getVoices();
      if (availableVoices.length > 0) {
        const englishVoices = availableVoices.filter((v) =>
          v.lang.toLowerCase().startsWith("en")
        );
        const pool = englishVoices.length > 0 ? englishVoices : availableVoices;
        const target = pool.find((v) => {
          const n = v.name.toLowerCase();
          return voiceMeta?.gender === "male"
            ? n.includes("male") ||
                n.includes("david") ||
                n.includes("daniel") ||
                n.includes("alex")
            : n.includes("female") ||
                n.includes("samantha") ||
                n.includes("karen") ||
                n.includes("zira");
        });
        if (target) {
          utterance.voice = target;
        }
      }

      utterance.onend = () => {
        setActiveId(null);
        setStatus("idle");
      };
      utterance.onerror = () => {
        setActiveId(null);
        setStatus("idle");
      };

      setActiveId(id);
      setStatus("playing");
      window.speechSynthesis.speak(utterance);
    },
    [playbackRate]
  );

  const play = useCallback(
    async (id: string, text: string, overrideVoiceId?: VoiceId) => {
      const targetVoice = overrideVoiceId ?? voiceId;

      if (activeId === id && (status === "playing" || status === "loading")) {
        stop();
        return;
      }

      stop();
      setError(null);
      setActiveId(id);
      setStatus("loading");

      const cacheKey = `${targetVoice}:${id}:${text.slice(0, 80)}`;
      const cached = cacheRef.current.get(cacheKey);

      const playWavBase64 = (base64: string) => {
        const audio = new Audio(`data:audio/wav;base64,${base64}`);
        audio.playbackRate = playbackRate;
        audioRef.current = audio;

        audio.onended = () => {
          audioRef.current = null;
          setActiveId(null);
          setStatus("idle");
        };

        audio.onerror = () => {
          audioRef.current = null;
          speakWithBrowserFallback(id, text, targetVoice);
        };

        setStatus("playing");
        audio.play().catch(() => {
          speakWithBrowserFallback(id, text, targetVoice);
        });
      };

      if (cached) {
        playWavBase64(cached);
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const response = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text,
            voiceId: targetVoice,
          }),
          signal: controller.signal,
        });

        const data = (await response.json()) as {
          audioBase64?: string;
          error?: string;
        };

        if (!response.ok || !data.audioBase64) {
          throw new Error(data.error || "Could not generate voice audio.");
        }

        if (cacheRef.current.size >= 12) {
          const oldestKey = cacheRef.current.keys().next().value;
          if (oldestKey) cacheRef.current.delete(oldestKey);
        }
        cacheRef.current.set(cacheKey, data.audioBase64);

        playWavBase64(data.audioBase64);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        // Fallback to native Android/browser speech synthesis if TTS quota/network is busy
        speakWithBrowserFallback(id, text, targetVoice);
      }
    },
    [activeId, playbackRate, speakWithBrowserFallback, status, stop, voiceId]
  );

  return {
    activeReadId: activeId,
    readStatus: status,
    readError: error,
    playReadAloud: play,
    stopReadAloud: stop,
  };
}
