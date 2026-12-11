import { useState } from "react";
import {
  Check,
  Download,
  Globe2,
  Loader2,
  Moon,
  ShieldCheck,
  Square,
  Sun,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { LANGUAGE_OPTIONS, VOICE_OPTIONS } from "../constants/modes";
import type { ReadAloudStatus } from "../hooks/useReadAloud";
import type { VoiceId } from "../types/assistant";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: "light" | "dark";
  onChangeTheme: (next: "light" | "dark") => void;
  preferredLanguage: string;
  onChangeLanguage: (lang: string) => void;
  memoryEnabled: boolean;
  memoryCount: number;
  onToggleMemoryEnabled: () => void;
  onOpenMemoryManager: () => void;
  webResearchDefault: boolean;
  onToggleWebResearchDefault: () => void;
  selectedVoiceId: VoiceId;
  onSelectVoice: (id: VoiceId) => void;
  playbackRate: number;
  onChangePlaybackRate: (rate: number) => void;
  autoRead: boolean;
  onToggleAutoRead: () => void;
  activeReadId: string | null;
  readStatus: ReadAloudStatus;
  onPreviewVoice: (id: VoiceId, sampleLine: string) => void;
  sessionCount: number;
  onClearAllChats: () => void;
  onExportLocalData: () => void;
  onWipeAllData: () => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  theme,
  onChangeTheme,
  preferredLanguage,
  onChangeLanguage,
  memoryEnabled,
  memoryCount,
  onToggleMemoryEnabled,
  onOpenMemoryManager,
  webResearchDefault,
  onToggleWebResearchDefault,
  selectedVoiceId,
  onSelectVoice,
  playbackRate,
  onChangePlaybackRate,
  autoRead,
  onToggleAutoRead,
  activeReadId,
  readStatus,
  onPreviewVoice,
  sessionCount,
  onClearAllChats,
  onExportLocalData,
  onWipeAllData,
}: SettingsModalProps) {
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [confirmWipeAll, setConfirmWipeAll] = useState(false);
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
      <h4 className="text-xs font-medium text-slate-500 dark:text-slate-400">
        {title}
      </h4>
      <div className="space-y-1.5">
        {voices.map((voice) => {
          const isSelected = selectedVoiceId === voice.id;
          const previewKey = `preview-${voice.id}`;
          const isPreviewActive = activeReadId === previewKey;
          const isLoading = isPreviewActive && readStatus === "loading";
          const isPlaying = isPreviewActive && readStatus === "playing";

          return (
            <div
              key={voice.id}
              className={`flex items-center justify-between gap-2.5 rounded-2xl border p-2 transition-colors ${
                isSelected
                  ? "border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/35"
                  : "border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-[#1A1D26] dark:hover:bg-slate-800/70"
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectVoice(voice.id)}
                className="flex min-h-[44px] flex-1 items-center gap-3 px-1 text-left"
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
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {voice.name}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-slate-300 dark:text-slate-600"
                    >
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
                  isPlaying
                    ? `Stop ${voice.name} sample`
                    : `Test ${voice.name} voice`
                }
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
              >
                {isLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600 dark:text-blue-400" />
                ) : isPlaying ? (
                  <Square className="h-3 w-3 fill-current text-blue-600 dark:text-blue-400" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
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
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="scrollbar-subtle w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 pb-safe shadow-2xl dark:border-slate-800 dark:bg-[#171A22] sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />

        <div className="mb-5 flex items-center justify-between gap-4 border-b border-slate-200/80 pb-4 dark:border-slate-800">
          <div>
            <h2
              id="settings-modal-title"
              className="font-display text-lg font-semibold text-slate-950 dark:text-white"
            >
              Settings &amp; Privacy
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Languages, voice, personal memory, research, and security controls
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5">
          {/* Theme Toggle */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Appearance
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Switch between light and dark mode
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => onChangeTheme("light")}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  theme === "light"
                    ? "bg-white text-slate-950 shadow-xs"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme("dark")}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  theme === "dark"
                    ? "bg-slate-700 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                <span>Dark</span>
              </button>
            </div>
          </div>

          {/* Multilingual & African Language Priority */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-4 dark:border-slate-800">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Preferred Language
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                African &amp; global languages for chat &amp; speech input
              </p>
            </div>
            <select
              value={preferredLanguage}
              onChange={(e) => onChangeLanguage(e.target.value)}
              aria-label="Preferred language"
              className="min-h-[40px] max-w-[175px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {LANGUAGE_OPTIONS.map((lang) => (
                <option key={lang.id} value={lang.id}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          {/* Internet Research & Personal Memory Controls */}
          <div className="space-y-4 border-t border-slate-200/80 pt-4 dark:border-slate-800">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="flex items-center gap-1.5 text-sm font-medium text-slate-900 dark:text-white">
                  <Globe2 className="h-4 w-4 text-blue-600 dark:text-sky-400" />
                  <span>Web Research by default</span>
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Checks free public references (Wikipedia, Wikinews, Crossref,
                  DuckDuckGo &amp; live URLs). Google Search Grounding requires
                  paid billing and remains off.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={webResearchDefault}
                onClick={onToggleWebResearchDefault}
                className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full p-1 transition-colors ${
                  webResearchDefault
                    ? "bg-blue-600 dark:bg-blue-500"
                    : "bg-slate-300 dark:bg-slate-700"
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 rounded-full bg-white shadow-xs transition-transform ${
                    webResearchDefault ? "translate-x-6" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  Optional Personal Memory ({memoryCount})
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Let the assistant remember your goals &amp; study notes
                  locally (disabled during Private Chats).
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenMemoryManager();
                  }}
                  className="mt-1.5 text-xs font-semibold text-blue-700 hover:underline dark:text-sky-400"
                >
                  Manage Memory &amp; Planner →
                </button>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={memoryEnabled}
                onClick={onToggleMemoryEnabled}
                className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full p-1 transition-colors ${
                  memoryEnabled
                    ? "bg-blue-600 dark:bg-blue-500"
                    : "bg-slate-300 dark:bg-slate-700"
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 rounded-full bg-white shadow-xs transition-transform ${
                    memoryEnabled ? "translate-x-6" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="border-t border-slate-200/80 pt-4 dark:border-slate-800 space-y-4">
            <div>
              <h3 className="text-sm font-medium text-slate-900 dark:text-white">
                Read-Aloud Voices
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose a female or male voice for spoken answers
              </p>
            </div>
            {renderVoiceGroup("Female Voices", femaleVoices)}
            {renderVoiceGroup("Male Voices", maleVoices)}
          </div>

          <div className="border-t border-slate-200/80 pt-4 dark:border-slate-800">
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

          <div className="flex items-center justify-between gap-4 border-t border-slate-200/80 pt-4 dark:border-slate-800">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Auto-read answers aloud
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Speak AI replies automatically when finished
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

          {/* Privacy & Local Security Controls */}
          <div className="space-y-3 border-t border-slate-200/80 pt-4 dark:border-slate-800">
            <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-900/70">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-sky-400" />
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                <span className="font-semibold text-slate-900 dark:text-white">
                  Privacy &amp; Security:
                </span>{" "}
                Your Gemini API key stays strictly on the server. Chats,
                planner tasks, CVs, and optional memories live on your device
                only. Use <span className="font-medium">Private Chat</span>{" "}
                anytime for zero-history sessions.
              </p>
            </div>

            {sessionCount > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    Chat History ({sessionCount})
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Saved locally on this device only
                  </p>
                </div>
                {confirmClearAll ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmClearAll(false);
                        onClearAllChats();
                      }}
                      className="min-h-[40px] rounded-xl bg-red-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-red-700 whitespace-nowrap"
                    >
                      Confirm Delete All
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(false)}
                      className="min-h-[40px] rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(true)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-200 px-3 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30 whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear All Chats</span>
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={onExportLocalData}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export My Data (JSON)</span>
              </button>

              {confirmWipeAll ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmWipeAll(false);
                      onWipeAllData();
                    }}
                    className="min-h-[40px] rounded-xl bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Wipe Everything
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmWipeAll(false)}
                    className="min-h-[40px] rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmWipeAll(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-200 px-3 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Reset All Local Data</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
