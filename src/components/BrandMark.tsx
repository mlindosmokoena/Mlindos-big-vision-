interface BrandMarkProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Original MLINDOS INTELLIGENCE AI geometric monogram mark.
 * Black, white, and subtle blue palette — distinct from ChatGPT and free of any feather motif.
 */
export function BrandMark({ size = "md", className = "" }: BrandMarkProps) {
  const dims =
    size === "sm"
      ? "h-8 w-8 rounded-lg"
      : size === "lg"
        ? "h-14 w-14 rounded-2xl"
        : "h-10 w-10 rounded-xl";

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-neutral-950 text-white ring-1 ring-neutral-900/15 dark:bg-white dark:text-neutral-950 dark:ring-white/20 ${dims} ${className}`}
      aria-label="MLINDOS INTELLIGENCE AI mark"
    >
      <svg
        viewBox="0 0 40 40"
        className="h-[68%] w-[68%]"
        fill="none"
        aria-hidden="true"
      >
        {/* Subtle blue intelligence diamond ring */}
        <rect
          x="5"
          y="5"
          width="30"
          height="30"
          rx="8"
          stroke="#2563EB"
          strokeOpacity="0.42"
          strokeWidth="1.6"
        />
        {/* Clean geometric M architecture */}
        <path
          d="M10.5 28V13.5L20 22.5L29.5 13.5V28"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Subtle blue apex node */}
        <circle cx="20" cy="11.5" r="2.3" fill="#2563EB" />
      </svg>
    </div>
  );
}
