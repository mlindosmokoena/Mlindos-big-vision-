import { BookOpenText } from "lucide-react";
import {
  CREATOR_CREDIT,
  FOUNDER_DESTINY_URL,
  FOUNDER_PORTRAIT_URL,
  OFFICIAL_APP_NAME,
  OFFICIAL_SLOGAN,
} from "../constants/modes";

interface FounderBrandShowcaseProps {
  onOpenAbout: () => void;
}

export function FounderBrandShowcase({
  onOpenAbout,
}: FounderBrandShowcaseProps) {
  return (
    <section
      aria-label="MLINDOS INTELLIGENCE AI official brand presentation"
      className="relative overflow-hidden rounded-3xl border border-blue-900/60 bg-gradient-to-br from-[#080b10] via-[#0c1629] to-[#080b10] text-white shadow-xl"
    >
      {/* Electric-blue subtle tech grid and atmospheric radial light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      >
        <div className="absolute -top-24 -left-16 h-64 w-64 rounded-full bg-blue-600/25 blur-3xl" />
        <div className="absolute -bottom-24 right-8 h-72 w-72 rounded-full bg-sky-400/20 blur-3xl" />
        <svg
          className="h-full w-full opacity-[0.14]"
          viewBox="0 0 800 360"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <pattern
              id="vision-grid"
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 40 0 L 0 0 0 40"
                stroke="#38BDF8"
                strokeWidth="0.7"
              />
            </pattern>
          </defs>
          <rect width="800" height="360" fill="url(#vision-grid)" />
          <path
            d="M0 285 Q 240 215 480 265 T 800 220"
            stroke="#60A5FA"
            strokeWidth="1.5"
          />
          <circle cx="480" cy="265" r="3.5" fill="#38BDF8" />
          <circle cx="240" cy="240" r="2.5" fill="#60A5FA" />
        </svg>
      </div>

      {/* Creative Dual-Photo Composition */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 md:items-stretch">
        {/* Blended Photography Canvas (Right / Top on mobile) */}
        <div className="relative min-h-[250px] overflow-hidden md:order-2 md:col-span-5 md:min-h-[300px]">
          {/* Second Photograph (Destiny Message & Technology Theme) blended into navy backdrop */}
          <img
            src={FOUNDER_DESTINY_URL}
            alt="Creator wearing navy technology shirt with Create My Own Destiny Without Committing A Crime"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-[52%_26%] opacity-80 saturate-[0.88] contrast-[1.06]"
          />

          {/* Seamless navy & electric-blue gradient blending masks */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#081736] via-[#091c42]/55 to-[#081736]/30"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#081736] via-transparent to-[#081736]/50"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-blue-700/20 mix-blend-color"
          />

          {/* Primary Founder Portrait (First Photograph) cleanly anchored in foreground */}
          <div className="relative flex h-full items-end justify-start p-4 sm:p-5 md:items-center md:justify-start md:pl-2">
            <div className="relative flex items-end gap-3">
              <div className="relative h-36 w-28 overflow-hidden rounded-2xl border border-sky-300/45 bg-[#0a1d44] shadow-2xl shadow-blue-950/80 ring-2 ring-blue-500/30 sm:h-44 sm:w-36">
                <img
                  src={FOUNDER_PORTRAIT_URL}
                  alt="Mlindos Mr AI Gumede — Founder Portrait"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-[50%_15%]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#06122b]/70 to-transparent"
                />
              </div>
              <div className="pb-1 md:hidden">
                <p className="font-mono text-[11px] font-medium tracking-wider text-sky-300">
                  FOUNDER &amp; VISION
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-200">
                  Real identity · Authentic purpose
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Official Brand Identity Typography & Story Trigger (Left / Bottom on mobile) */}
        <div className="flex flex-col justify-between p-5 sm:p-6 md:order-1 md:col-span-7 md:py-7 md:pr-2 md:pl-7">
          <div>
            <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-sky-300">
              {CREATOR_CREDIT}
            </p>

            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl text-balance">
              {OFFICIAL_APP_NAME}
            </h2>

            <p className="mt-2.5 text-sm leading-relaxed text-slate-200 sm:text-[15px]">
              An intelligent assistant built to help students, families,
              businesses, and everyday learners solve problems, speak naturally,
              and discover new opportunities.
            </p>

            <div className="mt-4 rounded-2xl border border-sky-400/25 bg-white/[0.05] px-3.5 py-2.5 backdrop-blur-xs">
              <p className="text-[11px] font-medium tracking-wide text-sky-300">
                Official Slogan
              </p>
              <p className="mt-0.5 font-display text-sm font-semibold tracking-wide text-white sm:text-[15px]">
                {OFFICIAL_SLOGAN}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenAbout}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 active:scale-[0.99] whitespace-nowrap shrink-0"
            >
              <BookOpenText className="h-4 w-4" />
              <span>About Mlindos – Our Story</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
