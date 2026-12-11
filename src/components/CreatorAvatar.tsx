import { useState } from "react";
import { FOUNDER_PORTRAIT_URL } from "../constants/modes";

interface CreatorAvatarProps {
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

export function CreatorAvatar({
  size = "sm",
  className = "",
}: CreatorAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const dims =
    size === "xs"
      ? "h-8 w-8 rounded-full"
      : size === "sm"
        ? "h-9 w-9 rounded-full"
        : size === "lg"
          ? "h-20 w-20 rounded-2xl"
          : "h-11 w-11 rounded-xl";

  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-[#0a1e44] ring-2 ring-blue-500/50 dark:ring-sky-400/50 ${dims} ${className}`}
    >
      {!imgFailed ? (
        <img
          src={FOUNDER_PORTRAIT_URL}
          alt="Mlindos Mr AI Gumede — Creator portrait"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-[50%_18%]"
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center font-display text-xs font-bold text-sky-200">
          MG
        </span>
      )}
    </div>
  );
}
