import { ExternalLink, MessageCircle } from "lucide-react";
import {
  FOUNDER_DESTINY_URL,
  FOUNDER_PORTRAIT_URL,
  FOUNDER_PROFILE,
} from "../constants/modes";

interface AboutFounderSectionProps {
  compact?: boolean;
}

export function AboutFounderSection({
  compact = false,
}: AboutFounderSectionProps) {
  const details = [
    { label: "Public name", value: FOUNDER_PROFILE.publicName },
    { label: "Real name", value: FOUNDER_PROFILE.realName },
    { label: "Born", value: FOUNDER_PROFILE.born },
    { label: "Birthplace", value: FOUNDER_PROFILE.birthplace },
    { label: "Creator credit", value: FOUNDER_PROFILE.creatorCredit },
  ];

  return (
    <section
      aria-labelledby={
        compact ? "modal-about-founder-title" : "welcome-about-founder-title"
      }
      className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-wider text-blue-700 dark:text-sky-400">
            OFFICIAL FOUNDER PROFILE
          </p>
          <h3
            id={
              compact
                ? "modal-about-founder-title"
                : "welcome-about-founder-title"
            }
            className="mt-0.5 font-display text-lg font-bold text-slate-950 dark:text-white"
          >
            About the Founder
          </h3>
        </div>
        <span className="font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {FOUNDER_PROFILE.publicName}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-12 sm:items-start">
        {/* Dual authentic photos: original founder portrait + brand inspiration photo */}
        <div className="grid grid-cols-2 gap-3 sm:col-span-5 sm:grid-cols-1">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#081736] dark:border-slate-800">
            <img
              src={FOUNDER_PORTRAIT_URL}
              alt="Lindelani Mohale (MLINDOS MR AI) founder portrait"
              referrerPolicy="no-referrer"
              className="h-44 w-full object-cover object-[50%_15%] sm:h-48"
            />
          </div>
          <div className="relative overflow-hidden rounded-2xl border border-blue-900/30 bg-[#081736]">
            <img
              src={FOUNDER_DESTINY_URL}
              alt="MLINDOS MR AI brand inspiration photo — Create My Own Destiny Without Committing A Crime"
              referrerPolicy="no-referrer"
              className="h-44 w-full object-cover object-[52%_26%] sm:h-44"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#06122b]/90 via-[#06122b]/40 to-transparent"
            />
            <p className="absolute inset-x-2.5 bottom-2 text-[11px] font-medium text-sky-100">
              Brand Inspiration
            </p>
          </div>
        </div>

        {/* Official Founder Details */}
        <div className="space-y-4 sm:col-span-7">
          <dl className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-800/40">
            {details.map((item) => (
              <div
                key={item.label}
                className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
              >
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">
                  {item.label}
                </dt>
                <dd className="text-sm font-semibold text-slate-900 dark:text-white sm:text-right">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="rounded-2xl border border-blue-900/30 bg-gradient-to-r from-[#071533] to-[#0d275c] p-3.5 text-white">
            <p className="font-mono text-[10px] tracking-wider text-sky-300">
              MOTTO
            </p>
            <p className="mt-1 font-display text-sm font-bold tracking-wide text-white">
              {FOUNDER_PROFILE.motto}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                WhatsApp contact
              </p>
              <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                {FOUNDER_PROFILE.whatsappDisplay}
              </p>
            </div>

            <a
              href={FOUNDER_PROFILE.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Chat on WhatsApp</span>
              <ExternalLink className="h-3.5 w-3.5 opacity-80" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
