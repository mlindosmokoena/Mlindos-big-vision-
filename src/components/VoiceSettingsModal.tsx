import { Check, Loader2, Square, Volume2, X } from "lucide-react";
import { VOICE_OPTIONS } from "../constants/modes";
import type { VoiceId } from "../types/assistant";
import type { ReadAloudStatus } from "../hooks/useReadAloud";

interface VoiceSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedVoiceId: VoiceId;
  onSelectVoice: (id: VoiceId) => void;
  playbackRate: number;
  onChangePlaybackRate: (rate: number) => void;
  autoRead: boolean;
  onToggleAutoRead: () => void;
  activeReadId: string | null;
  readStatus: ReadAloudStatus;
  onPreviewVoice: (id: VoiceId, sampleLine: string) => void;
}

export function VoiceSettingsModal({
  isOpen,
  onClose,
  selectedVoiceId,
  onSelectVoice,
  playbackRate,
  onChangePlaybackRate,
  autoRead,
  onToggleAutoRead,
  activeReadId,
  readStatus,
  onPreviewVoice,
}: VoiceSettingsModalProps) {
  if (!isOpen) return null;

  const femaleVoices = VOICE_OPTIONS.filter((v) => v.gender === "female");
  const maleVoices = VOICE_OPTIONS.filter((v) => v.gender === "male");
  const speedOptions = [
    { label: "0.9x", value: 0.9 },
    { label: "1.0x", value: 1.0 },
    { label: "1.15x", value: 1.15 },
  ];

  const renderVoiceGroup = (title: string, voices: typeof VOICE_OPTIONS) => (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
        {title}
      </h3>
      <div className="space-y-2">
        {voices.map((voice) => {
          const isSelected = selectedVoiceId === voice.id;
          const previewKey = `preview-${voice.id}`;
          const isPreviewActive = activeReadId === previewKey;
          const isLoading = isPreviewActive && readStatus === "loading";
          const isPlaying = isPreviewActive && readStatus === "playing";

          return (
            <div
              key={voice.id}
              className={`flex items-center justify-between gap-3 rounded-2xl border p-2.5 transition-colors ${
                isSelected
                  ? "border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40"
                  : "border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/70"
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectVoice(voice.id)}
                className="flex min-h-[44px] flex-1 items-center gap-3 text-left"
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    isSelected
                      ? "border-blue-600 bg-blue-600 text-white dark:border-blue-500 dark:bg-blue-500"
                      : "border-slate-300 dark:border-slate-600"
                  }`}
                >
                  {isSelected && <Check className="h-3.5 w-3.5" />}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {voice.name}
                    </span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                      ·
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {voice.tone}
                    </span>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onPreviewVoice(voice.id, voice.sampleLine)}
                aria-label={
                  isPlaying ? `Stop ${voice.name} sample` : `Test ${voice.name} voice`
                }
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-blue-600 dark:text-blue-400" />
                ) : isPlaying ? (
                  <Square className="h-3.5 w-3.5 fill-current text-blue-600 dark:text-blue-400" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
                <span>{isPlaying ? "Stop" : "Test"}</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-settings-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 pb-safe shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />

        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h2
              id="voice-settings-title"
              className="font-display text-lg font-semibold text-slate-950 dark:text-white"
            >
              Read-Aloud Voice Settings
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Choose a female or male voice for spoken answers.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice settings"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5">
          {renderVoiceGroup("Female Voices", femaleVoices)}
          {renderVoiceGroup("Male Voices", maleVoices)}

          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  Speaking Speed
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Adjust read-aloud pacing
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                {speedOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChangePlaybackRate(opt.value)}
                    className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                      playbackRate === opt.value
                        ? "bg-white text-slate-950 shadow-xs dark:bg-slate-700 dark:text-white"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Auto-read answers aloud
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Automatically speak replies when finished
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoRead}
              onClick={onToggleAutoRead}
              className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full p-1 transition-colors ${
                autoRead
                  ? "bg-blue-600 dark:bg-blue-500"
                  : "bg-slate-300 dark:bg-slate-700"
              }`}
            >
              <span
                className={`inline-block h-6 w-6 rounded-full bg-white shadow-xs transition-transform ${
                  autoRead ? "translate-x-6" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
