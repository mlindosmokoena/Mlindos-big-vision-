import { useState, useEffect, useRef, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  Hand,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  RotateCcw,
} from "lucide-react";
import {
  CREATOR_CREDIT,
  OFFICIAL_APP_NAME,
  VOICE_OPTIONS,
} from "../constants/modes";
import type {
  LiveEngineType,
  LiveTranscriptItem,
  LiveVoicePhase,
} from "../hooks/useLiveVoiceConversation";
import type { VoiceId } from "../types/assistant";
import { BrandMark } from "./BrandMark";

interface LiveVoiceModalProps {
  isOpen: boolean;
  phase: LiveVoicePhase;
  engine: LiveEngineType;
  isMuted: boolean;
  audioLevel: number;
  statusNote: string | null;
  errorMessage: string | null;
  transcripts: LiveTranscriptItem[];
  selectedVoiceId: VoiceId;
  onChangeVoice: (id: VoiceId) => void;
  onToggleMute: () => void;
  onInterrupt: () => void;
  onSendText: (text: string) => void;
  onEnd: () => void;
  onRetry: () => void;
}

const WAVE_HEIGHT_FACTORS = [
  0.32, 0.55, 0.78, 0.96, 0.65, 1.0, 0.84, 0.92, 0.62, 0.98, 0.75, 0.52, 0.35,
];

export function LiveVoiceModal({
  isOpen,
  phase,
  engine,
  isMuted,
  audioLevel,
  statusNote,
  errorMessage,
  transcripts,
  selectedVoiceId,
  onChangeVoice,
  onToggleMute,
  onInterrupt,
  onSendText,
  onEnd,
  onRetry,
}: LiveVoiceModalProps) {
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const [textDraft, setTextDraft] = useState("");
  const [copiedTranscript, setCopiedTranscript] = useState(false);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcripts]);

  if (!isOpen) return null;

  const activeVoice =
    VOICE_OPTIONS.find((v) => v.id === selectedVoiceId) ?? VOICE_OPTIONS[0];

  const isSpeaking = phase === "speaking";
  const isListening = phase === "listening";
  const isThinking = phase === "thinking" || phase === "connecting";

  const phaseTitle =
    phase === "connecting"
      ? "Connecting Live Voice..."
      : phase === "speaking"
        ? `${activeVoice.name} is speaking`
        : phase === "thinking"
          ? "Thinking..."
          : phase === "muted"
            ? "Microphone muted"
            : phase === "error"
              ? "Microphone issue"
              : "Listening — speak naturally";

  const phaseSubtitle =
    phase === "speaking"
      ? "Speak anytime or tap Interrupt to jump in"
      : phase === "listening"
        ? "Continuous hands-free conversation active"
        : phase === "muted"
          ? "Tap Unmute or type a message below"
          : engine === "live"
            ? "Real-time audio stream · Free tier"
            : "Free-tier Speech + TTS conversation";

  const orbScale =
    phase === "muted" || phase === "error"
      ? 1
      : 1 + Math.min(0.24, audioLevel * 0.25);

  const handleCopyTranscript = async () => {
    if (transcripts.length === 0) return;
    const text = transcripts
      .map(
        (t) =>
          `${t.role === "user" ? "You" : OFFICIAL_APP_NAME}: ${t.text.trim()}`
      )
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTranscript(true);
      setTimeout(() => setCopiedTranscript(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSubmitText = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = textDraft.trim();
    if (!cleaned) return;
    onSendText(cleaned);
    setTextDraft("");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex h-[100dvh] flex-col bg-white text-neutral-950 dark:bg-[#0B0D11] dark:text-white"
      role="dialog"
      aria-modal="true"
      aria-label="Live Voice Conversation"
    >
      {/* Clean Minimal Top Bar with Back to Chat + Voice Selector */}
      <header className="pt-safe flex h-16 shrink-0 items-center justify-between gap-2 border-b border-neutral-200/70 px-3 dark:border-neutral-800/80 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <BrandMark size="sm" />
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold text-neutral-950 dark:text-white">
              Live Voice · {OFFICIAL_APP_NAME}
            </p>
            <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
              {engine === "live" ? "Live Audio" : "Speech + TTS"} ·{" "}
              {activeVoice.name} (
              {activeVoice.gender === "female" ? "Female" : "Male"})
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {transcripts.length > 0 && (
            <button
              type="button"
              onClick={() => void handleCopyTranscript()}
              aria-label="Copy conversation transcript"
              title="Copy transcript"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-2.5 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:bg-[#161922] dark:text-neutral-200 dark:hover:bg-neutral-800 whitespace-nowrap shrink-0"
            >
              {copiedTranscript ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="hidden sm:inline">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Transcript</span>
                </>
              )}
            </button>
          )}

          <label htmlFor="live-voice-picker" className="sr-only">
            Select male or female voice
          </label>
          <select
            id="live-voice-picker"
            value={selectedVoiceId}
            onChange={(e) => onChangeVoice(e.target.value as VoiceId)}
            className="min-h-[40px] max-w-[132px] truncate rounded-xl border border-neutral-200 bg-neutral-50 px-2.5 text-xs font-medium text-neutral-800 focus:border-blue-600 focus:outline-none dark:border-neutral-700 dark:bg-[#161922] dark:text-neutral-200"
          >
            {VOICE_OPTIONS.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} ({v.gender === "female" ? "Female" : "Male"})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onEnd}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 text-xs font-semibold text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:bg-[#161922] dark:text-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Back to Chat</span>
            <span className="sm:hidden">Chat</span>
          </button>
        </div>
      </header>

      {/* Main Stage: Animated Sound Wave + Scrolling Transcript */}
      <div className="flex min-h-0 flex-1 flex-col items-center px-4 pt-4 pb-3 sm:px-6">
        {/* Animated Voice Orb + Sound Waves */}
        <div className="flex shrink-0 flex-col items-center">
          <div className="relative flex h-32 w-32 items-center justify-center sm:h-40 sm:w-40">
            <div
              aria-hidden="true"
              style={{ transform: `scale(${orbScale * 1.12})` }}
              className={`absolute inset-0 rounded-full transition-transform duration-150 ${
                isSpeaking
                  ? "bg-blue-500/20 dark:bg-blue-400/20"
                  : isListening
                    ? "bg-blue-600/15 dark:bg-blue-500/20"
                    : "bg-neutral-200/60 dark:bg-neutral-800/40"
              }`}
            />

            <div
              style={{ transform: `scale(${orbScale})` }}
              className={`relative flex h-24 w-24 items-center justify-center rounded-full shadow-lg transition-transform duration-150 sm:h-28 sm:w-28 ${
                phase === "error"
                  ? "bg-red-600 text-white"
                  : phase === "muted"
                    ? "bg-neutral-200 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300"
                    : isSpeaking
                      ? "bg-gradient-to-br from-neutral-950 via-blue-700 to-blue-500 text-white"
                      : "bg-gradient-to-br from-neutral-950 via-[#0d1f3d] to-blue-700 text-white"
              }`}
            >
              {isThinking ? (
                <Loader2 className="h-8 w-8 animate-spin" />
              ) : phase === "muted" ? (
                <MicOff className="h-8 w-8" />
              ) : (
                <div
                  className="flex h-12 items-center justify-center gap-1"
                  aria-hidden="true"
                >
                  {WAVE_HEIGHT_FACTORS.slice(0, 7).map((factor, idx) => {
                    const activeBoost =
                      isSpeaking || isListening
                        ? Math.max(0.24, Math.min(1, audioLevel * factor * 1.45 + 0.18))
                        : 0.22;
                    return (
                      <span
                        key={idx}
                        style={{
                          height: `${Math.round(activeBoost * 42)}px`,
                          transitionDelay: `${idx * 25}ms`,
                        }}
                        className="w-1.5 rounded-full bg-white/95 transition-[height] duration-150"
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div
            className="mt-2 flex h-6 items-center justify-center gap-1.5"
            aria-hidden="true"
          >
            {WAVE_HEIGHT_FACTORS.map((factor, idx) => {
              const barPct =
                phase === "muted" || phase === "error"
                  ? 18
                  : isSpeaking || isListening
                    ? Math.max(
                        20,
                        Math.min(
                          100,
                          Math.round((audioLevel * factor * 1.3 + 0.14) * 100)
                        )
                      )
                    : 24;
              return (
                <span
                  key={idx}
                  style={{ height: `${barPct}%` }}
                  className={`w-1 rounded-full transition-[height] duration-150 ${
                    isSpeaking
                      ? "bg-sky-500 dark:bg-sky-400"
                      : isListening
                        ? "bg-blue-700 dark:bg-blue-400"
                        : "bg-slate-300 dark:bg-slate-700"
                  }`}
                />
              );
            })}
          </div>

          <h2 className="mt-2.5 text-center font-display text-lg font-semibold text-slate-950 dark:text-white sm:text-xl">
            {phaseTitle}
          </h2>
          <p className="mt-0.5 text-center text-xs text-slate-500 dark:text-slate-400">
            {phaseSubtitle}
          </p>

          {(statusNote || errorMessage) && (
            <div
              className={`mt-3 flex max-w-md items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs ${
                errorMessage
                  ? "border-red-200 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
                  : "border-blue-200 bg-blue-50/80 text-blue-950 dark:border-blue-900/60 dark:bg-blue-950/35 dark:text-sky-100"
              }`}
            >
              <span className="flex-1">{errorMessage || statusNote}</span>
              {errorMessage && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-red-600 px-2.5 text-xs font-semibold text-white hover:bg-red-700 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Retry</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Conversation Transcript */}
        <div className="scrollbar-subtle mt-4 w-full max-w-2xl flex-1 overflow-y-auto rounded-3xl border border-neutral-200/80 bg-[#F9F9FB] p-4 dark:border-neutral-800 dark:bg-[#13161E]">
          {transcripts.length === 0 ? (
            <div className="flex h-full min-h-[110px] flex-col items-center justify-center text-center">
              <p className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                Live conversation transcript
              </p>
              <p className="mt-1 max-w-xs text-xs text-neutral-400 dark:text-neutral-500">
                Start speaking—or type a message below—and {OFFICIAL_APP_NAME}&apos;s
                spoken replies will appear here in real time.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {transcripts.map((item) => (
                <div
                  key={item.id}
                  className={`flex ${
                    item.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      item.role === "user"
                        ? "bg-neutral-950 text-white dark:bg-blue-600"
                        : "border border-neutral-200 bg-white text-neutral-950 dark:border-neutral-800 dark:bg-[#1A1E28] dark:text-neutral-100"
                    }`}
                  >
                    <p className="mb-0.5 text-[10px] font-semibold opacity-75">
                      {item.role === "user" ? "You" : OFFICIAL_APP_NAME}
                    </p>
                    <p className="whitespace-pre-wrap">{item.text}</p>
                  </div>
                </div>
              ))}
              <div ref={transcriptEndRef} />
            </div>
          )}
        </div>
      </div>

      {/* Bottom Text Fallback + Voice Controls Dock */}
      <footer className="pb-safe shrink-0 border-t border-neutral-200/70 bg-white px-4 pt-3 dark:border-neutral-800/80 dark:bg-[#0B0D11] sm:px-6">
        <form
          onSubmit={handleSubmitText}
          className="mx-auto mb-3 flex max-w-md items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1.5 dark:border-neutral-800 dark:bg-[#161922]"
        >
          <input
            type="text"
            value={textDraft}
            onChange={(e) => setTextDraft(e.target.value)}
            placeholder="Or type a message to hear spoken reply..."
            aria-label="Type message during live voice conversation"
            className="min-h-[34px] min-w-0 flex-1 bg-transparent px-1 text-xs text-neutral-900 placeholder:text-neutral-500 focus:outline-none dark:text-white dark:placeholder:text-neutral-400"
          />
          <button
            type="submit"
            disabled={!textDraft.trim() || phase === "connecting"}
            aria-label="Send typed message in voice session"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white transition-colors hover:bg-blue-700 disabled:bg-neutral-200 disabled:text-neutral-400 dark:disabled:bg-neutral-800 dark:disabled:text-neutral-600"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        </form>

        <div className="mx-auto flex max-w-md items-center justify-center gap-6">
          {/* Mute / Unmute */}
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
              className={`flex h-13 w-13 items-center justify-center rounded-full border transition-colors ${
                isMuted
                  ? "border-amber-500 bg-amber-500 text-white hover:bg-amber-600"
                  : "border-slate-200 bg-slate-100 text-slate-800 hover:bg-slate-200 dark:border-slate-700 dark:bg-[#1B202C] dark:text-slate-100 dark:hover:bg-[#252B3B]"
              }`}
            >
              {isMuted ? (
                <MicOff className="h-5.5 w-5.5" />
              ) : (
                <Mic className="h-5.5 w-5.5" />
              )}
            </button>
            <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
              {isMuted ? "Unmute" : "Mute"}
            </span>
          </div>

          {/* Interrupt AI */}
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={onInterrupt}
              disabled={!isSpeaking && phase !== "thinking"}
              aria-label="Interrupt AI and speak"
              className="flex h-13 w-13 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-slate-800 transition-colors hover:bg-blue-50 hover:text-blue-700 disabled:opacity-40 dark:border-slate-700 dark:bg-[#1B202C] dark:text-slate-100 dark:hover:bg-blue-950/50 dark:hover:text-sky-300"
            >
              <Hand className="h-5.5 w-5.5" />
            </button>
            <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
              Interrupt
            </span>
          </div>

          {/* End Conversation */}
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={onEnd}
              aria-label="End live voice conversation"
              className="flex h-13 w-13 items-center justify-center rounded-full bg-red-600 text-white shadow-md transition-colors hover:bg-red-700"
            >
              <PhoneOff className="h-5.5 w-5.5" />
            </button>
            <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
              End
            </span>
          </div>
        </div>

        <p className="mt-2 text-center text-[10px] text-slate-400 dark:text-slate-500">
          {CREATOR_CREDIT}
        </p>
      </footer>
    </div>
  );
}
