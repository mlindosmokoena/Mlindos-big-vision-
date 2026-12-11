import { X } from "lucide-react";
import {
  ABOUT_STORY_PARAGRAPHS,
  CREATOR_CREDIT,
  FOUNDER_DESTINY_URL,
  OFFICIAL_APP_NAME,
  OFFICIAL_SLOGAN,
} from "../constants/modes";
import { AboutFounderSection } from "./AboutFounderSection";
import { CreatorAvatar } from "./CreatorAvatar";

interface AboutMlindosModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AboutMlindosModal({
  isOpen,
  onClose,
}: AboutMlindosModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-mlindos-title"
      onClick={onClose}
    >
      <div
        className="scrollbar-subtle w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 pb-safe shadow-2xl dark:border-slate-800 dark:bg-[#171A22] sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />

        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-3.5">
            <CreatorAvatar size="lg" />
            <div>
              <p className="font-mono text-[11px] font-semibold tracking-wider text-blue-700 dark:text-sky-400">
                {CREATOR_CREDIT}
              </p>
              <h2
                id="about-mlindos-title"
                className="mt-1 font-display text-xl font-bold tracking-tight text-slate-950 dark:text-white"
              >
                About Mlindos – Our story
              </h2>
              <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                {OFFICIAL_APP_NAME}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close About Mlindos"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* Official Slogan Banner */}
          <div className="rounded-2xl border border-neutral-800 bg-gradient-to-r from-neutral-950 via-[#0d1829] to-neutral-950 p-4 text-white">
            <p className="font-mono text-[11px] tracking-wider text-blue-400">
              OFFICIAL SLOGAN
            </p>
            <p className="mt-1 font-display text-base font-bold tracking-wide text-white">
              {OFFICIAL_SLOGAN}
            </p>
          </div>

          {/* Story Prose + Integrated Destiny Photograph */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-12 sm:items-start">
            <div className="space-y-3 text-[15px] leading-relaxed text-slate-700 dark:text-slate-300 sm:col-span-7">
              {ABOUT_STORY_PARAGRAPHS.map((paragraph, index) => (
                <p
                  key={index}
                  className={
                    index === 0
                      ? "font-semibold text-slate-950 dark:text-white"
                      : ""
                  }
                >
                  {paragraph}
                </p>
              ))}
            </div>

            <div className="sm:col-span-5">
              <div className="relative overflow-hidden rounded-2xl border border-blue-900/30 bg-[#081736]">
                <img
                  src={FOUNDER_DESTINY_URL}
                  alt="Mlindos Gumede wearing navy Create My Own Destiny Without Committing A Crime shirt"
                  referrerPolicy="no-referrer"
                  className="h-64 w-full object-cover object-[50%_24%] sm:h-72"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#06122b]/95 via-[#06122b]/50 to-transparent"
                />
                <p className="absolute inset-x-3 bottom-3 text-xs font-medium text-sky-100">
                  {OFFICIAL_SLOGAN}
                </p>
              </div>
            </div>
          </div>

          <AboutFounderSection compact />

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>{CREATOR_CREDIT}</span>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl bg-blue-700 px-5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
            >
              Back to Assistant
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
