import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  Check,
  Download,
  ImagePlus,
  Info,
  Loader2,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { DesignCategoryId, DesignLayoutId } from "../types/assistant";

interface DesignPalette {
  id: string;
  label: string;
  bg1: string;
  bg2: string;
  accent: string;
  text: string;
  muted: string;
  swatchClass: string;
}

const DESIGN_PALETTES: DesignPalette[] = [
  {
    id: "navy_electric",
    label: "Navy & Electric Blue",
    bg1: "#071533",
    bg2: "#0F2B66",
    accent: "#38BDF8",
    text: "#FFFFFF",
    muted: "#BAE6FD",
    swatchClass: "bg-blue-700",
  },
  {
    id: "minimal_light",
    label: "Crisp White & Ink",
    bg1: "#FFFFFF",
    bg2: "#F1F5F9",
    accent: "#1D4ED8",
    text: "#0F172A",
    muted: "#475569",
    swatchClass: "bg-white border border-slate-300",
  },
  {
    id: "emerald_gold",
    label: "Emerald & Gold",
    bg1: "#062C22",
    bg2: "#0B4F3D",
    accent: "#FBBF24",
    text: "#FFFFFF",
    muted: "#A7F3D0",
    swatchClass: "bg-emerald-700",
  },
  {
    id: "crimson_dark",
    label: "Crimson Studio",
    bg1: "#2A0810",
    bg2: "#681123",
    accent: "#FCA5A5",
    text: "#FFFFFF",
    muted: "#FECDD3",
    swatchClass: "bg-red-700",
  },
  {
    id: "royal_purple",
    label: "Royal Violet",
    bg1: "#1D0E3A",
    bg2: "#431D87",
    accent: "#C4B5FD",
    text: "#FFFFFF",
    muted: "#DDD6FE",
    swatchClass: "bg-violet-700",
  },
  {
    id: "rose_blush",
    label: "Rose Invitation",
    bg1: "#FFF1F5",
    bg2: "#FFE4EE",
    accent: "#BE185D",
    text: "#4C0519",
    muted: "#831843",
    swatchClass: "bg-pink-600",
  },
  {
    id: "midnight_gold",
    label: "Black & Gold",
    bg1: "#0B0D12",
    bg2: "#1A1E29",
    accent: "#EAB308",
    text: "#FFFFFF",
    muted: "#FDE68A",
    swatchClass: "bg-gray-900",
  },
];

const CATEGORIES: {
  id: DesignCategoryId;
  label: string;
  width: number;
  height: number;
  defaults: {
    headline: string;
    subheadline: string;
    details: string;
    footerText: string;
  };
}[] = [
  {
    id: "poster",
    label: "Poster",
    width: 900,
    height: 1125,
    defaults: {
      headline: "BIG VISION WORKSHOP",
      subheadline: "Empowering Students & Creators With Technology",
      details: "Saturday · 10:00 AM · Community Innovation Hall",
      footerText: "Hosted by MLINDOS INTELLIGENCE AI",
    },
  },
  {
    id: "logo",
    label: "Logo",
    width: 900,
    height: 900,
    defaults: {
      headline: "MLINDOS STUDIO",
      subheadline: "INTELLIGENCE & DESIGN",
      details: "Innovation · Knowledge · Purpose",
      footerText: "EST. 2026",
    },
  },
  {
    id: "invitation",
    label: "Invitation",
    width: 900,
    height: 1200,
    defaults: {
      headline: "YOU ARE INVITED",
      subheadline: "Annual Youth Excellence Celebration",
      details: "Join us for an afternoon of inspiration, learning, and community.",
      footerText: "RSVP: +27 75 425 1624",
    },
  },
  {
    id: "business_card",
    label: "Business Card",
    width: 1050,
    height: 600,
    defaults: {
      headline: "Lindelani Mohale",
      subheadline: "Founder · MLINDOS INTELLIGENCE AI",
      details: "AI Assistant · Study Tools · Digital Solutions",
      footerText: "WhatsApp: +27 75 425 1624",
    },
  },
  {
    id: "social",
    label: "Social Post",
    width: 1080,
    height: 1080,
    defaults: {
      headline: "CREATE YOUR DESTINY",
      subheadline: "Learn Smarter Every Single Day",
      details: "Maths · Science · CVs · Job Applications · Voice AI",
      footerText: "MLINDOS INTELLIGENCE AI",
    },
  },
];

const DESIGN_FONTS = [
  {
    id: "modern_sans",
    label: "Modern Sans",
    display: '"Bricolage Grotesque", system-ui, sans-serif',
    body: '"Plus Jakarta Sans", system-ui, sans-serif',
  },
  {
    id: "editorial_serif",
    label: "Editorial Serif",
    display: 'Georgia, "Times New Roman", serif',
    body: '"Plus Jakarta Sans", system-ui, sans-serif',
  },
  {
    id: "clean_grotesk",
    label: "Clean Grotesk",
    display: '"Plus Jakarta Sans", system-ui, sans-serif',
    body: '"Plus Jakarta Sans", system-ui, sans-serif',
  },
  {
    id: "tech_mono",
    label: "Tech Mono",
    display: '"JetBrains Mono", monospace',
    body: '"JetBrains Mono", monospace',
  },
] as const;

const LAYOUTS: { id: DesignLayoutId; label: string }[] = [
  { id: "geometric", label: "Geometric" },
  { id: "split", label: "Split Card" },
  { id: "centered", label: "Centered Emblem" },
  { id: "techframe", label: "Tech Frame" },
];

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export function CreativeDesignStudio() {
  const [category, setCategory] = useState<DesignCategoryId>("poster");
  const [layout, setLayout] = useState<DesignLayoutId>("geometric");
  const [paletteId, setPaletteId] = useState<string>(DESIGN_PALETTES[0].id);
  const [fontId, setFontId] = useState<string>(DESIGN_FONTS[0].id);

  const [headline, setHeadline] = useState(CATEGORIES[0].defaults.headline);
  const [subheadline, setSubheadline] = useState(
    CATEGORIES[0].defaults.subheadline
  );
  const [details, setDetails] = useState(CATEGORIES[0].defaults.details);
  const [footerText, setFooterText] = useState(
    CATEGORIES[0].defaults.footerText
  );

  const [topicPrompt, setTopicPrompt] = useState("");
  const [isSuggestingCopy, setIsSuggestingCopy] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);

  // Uploaded photo & editing state
  const [photoImg, setPhotoImg] = useState<HTMLImageElement | null>(null);
  const [photoBrightness, setPhotoBrightness] = useState(100);
  const [photoContrast, setPhotoContrast] = useState(105);
  const [photoSaturation, setPhotoSaturation] = useState(100);
  const [photoZoom, setPhotoZoom] = useState(100);
  const [photoOffsetX, setPhotoOffsetX] = useState(0);
  const [photoOffsetY, setPhotoOffsetY] = useState(0);
  const [photoOpacity, setPhotoOpacity] = useState(95);
  const [photoFrame, setPhotoFrame] = useState<"rounded" | "circle" | "backdrop">(
    "rounded"
  );
  const [downloaded, setDownloaded] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeCategory =
    CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0];
  const palette =
    DESIGN_PALETTES.find((p) => p.id === paletteId) ?? DESIGN_PALETTES[0];
  const activeFont =
    DESIGN_FONTS.find((f) => f.id === fontId) ?? DESIGN_FONTS[0];

  const handleCategoryChange = (nextId: DesignCategoryId) => {
    setCategory(nextId);
    const meta = CATEGORIES.find((c) => c.id === nextId);
    if (meta) {
      setHeadline(meta.defaults.headline);
      setSubheadline(meta.defaults.subheadline);
      setDetails(meta.defaults.details);
      setFooterText(meta.defaults.footerText);
    }
  };

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => setPhotoImg(img);
      img.src = String(reader.result ?? "");
    };
    reader.readAsDataURL(file);
  };

  const handleSuggestCopy = async () => {
    if (!topicPrompt.trim() || isSuggestingCopy) return;
    setCopyError(null);
    setIsSuggestingCopy(true);
    try {
      const response = await fetch("/api/design/copy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, topic: topicPrompt.trim() }),
      });
      const data = (await response.json()) as {
        headline?: string;
        subheadline?: string;
        details?: string;
        footerText?: string;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error || "Could not suggest design text.");
      }
      if (data.headline) setHeadline(data.headline);
      if (data.subheadline) setSubheadline(data.subheadline);
      if (data.details) setDetails(data.details);
      if (data.footerText) setFooterText(data.footerText);
    } catch (err) {
      setCopyError(
        err instanceof Error ? err.message : "Could not suggest copy."
      );
    } finally {
      setIsSuggestingCopy(false);
    }
  };

  // Render template + edited photo onto canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = activeCategory.width;
    const H = activeCategory.height;
    canvas.width = W;
    canvas.height = H;

    // 1. Background gradient
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, palette.bg1);
    grad.addColorStop(1, palette.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // 2. Layout-specific geometric accents
    ctx.save();
    if (layout === "geometric") {
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = palette.accent;
      ctx.beginPath();
      ctx.arc(W * 0.88, H * 0.16, Math.min(W, H) * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(W * 0.12, H * 0.88, Math.min(W, H) * 0.22, 0, Math.PI * 2);
      ctx.fill();
    } else if (layout === "techframe") {
      ctx.strokeStyle = palette.accent;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 3;
      ctx.strokeRect(32, 32, W - 64, H - 64);
      ctx.globalAlpha = 0.1;
      for (let x = 60; x < W - 40; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 32);
        ctx.lineTo(x, H - 32);
        ctx.stroke();
      }
    } else if (layout === "split") {
      ctx.fillStyle = palette.accent;
      ctx.globalAlpha = 0.15;
      ctx.fillRect(0, 0, W * 0.36, H);
    }
    ctx.restore();

    // 3. Draw uploaded & edited photo
    const drawPhotoInRect = (
      rx: number,
      ry: number,
      rw: number,
      rh: number,
      shape: "rounded" | "circle" | "backdrop"
    ) => {
      if (!photoImg) return;
      ctx.save();
      ctx.globalAlpha = photoOpacity / 100;
      ctx.filter = `brightness(${photoBrightness}%) contrast(${photoContrast}%) saturate(${photoSaturation}%)`;

      ctx.beginPath();
      if (shape === "circle") {
        const radius = Math.min(rw, rh) / 2;
        ctx.arc(rx + rw / 2, ry + rh / 2, radius, 0, Math.PI * 2);
      } else if (shape === "rounded") {
        ctx.roundRect(rx, ry, rw, rh, 28);
      } else {
        ctx.rect(rx, ry, rw, rh);
      }
      ctx.clip();

      const scaleBase = Math.max(rw / photoImg.width, rh / photoImg.height);
      const scale = scaleBase * (photoZoom / 100);
      const dw = photoImg.width * scale;
      const dh = photoImg.height * scale;
      const dx = rx + (rw - dw) / 2 + (photoOffsetX / 100) * (rw * 0.5);
      const dy = ry + (rh - dh) / 2 + (photoOffsetY / 100) * (rh * 0.5);

      ctx.drawImage(photoImg, dx, dy, dw, dh);
      ctx.restore();

      if (shape !== "backdrop") {
        ctx.save();
        ctx.strokeStyle = palette.accent;
        ctx.lineWidth = 4;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        if (shape === "circle") {
          const radius = Math.min(rw, rh) / 2;
          ctx.arc(rx + rw / 2, ry + rh / 2, radius, 0, Math.PI * 2);
        } else {
          ctx.roundRect(rx, ry, rw, rh, 28);
        }
        ctx.stroke();
        ctx.restore();
      }
    };

    if (photoImg && photoFrame === "backdrop") {
      drawPhotoInRect(0, 0, W, H, "backdrop");
      ctx.save();
      ctx.fillStyle = palette.bg1;
      ctx.globalAlpha = 0.58;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // 4. Position photo slot when not full backdrop
    const isWideCard = category === "business_card";
    const hasInsetPhoto = Boolean(photoImg && photoFrame !== "backdrop");

    if (hasInsetPhoto) {
      if (isWideCard) {
        drawPhotoInRect(W - 330, 85, 250, 250, photoFrame);
      } else if (layout === "centered" || category === "logo") {
        const size = Math.min(W, H) * 0.34;
        drawPhotoInRect((W - size) / 2, H * 0.11, size, size, photoFrame);
      } else {
        const pw = W * 0.72;
        const ph = H * 0.35;
        drawPhotoInRect((W - pw) / 2, H * 0.1, pw, ph, photoFrame);
      }
    } else if (category === "logo" || layout === "centered") {
      // Crisp vector emblem ring when no photo uploaded
      ctx.save();
      const cx = W / 2;
      const cy = isWideCard ? H * 0.25 : H * 0.24;
      const r = Math.min(W, H) * 0.11;
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Typography
    const padX = isWideCard ? 72 : 80;
    const isCentered =
      layout === "centered" || category === "logo" || category === "invitation";
    const textMaxW = isWideCard && hasInsetPhoto ? W - 440 : W - padX * 2;
    const textAnchorX = isCentered && !isWideCard ? W / 2 : padX;

    ctx.textAlign = isCentered && !isWideCard ? "center" : "left";
    ctx.textBaseline = "top";

    let cursorY = isWideCard
      ? 95
      : hasInsetPhoto || category === "logo" || layout === "centered"
        ? H * 0.51
        : H * 0.22;

    // Accent bar above headline
    ctx.fillStyle = palette.accent;
    if (isCentered && !isWideCard) {
      ctx.fillRect(W / 2 - 48, cursorY - 26, 96, 5);
    } else {
      ctx.fillRect(padX, cursorY - 24, 84, 5);
    }

    // Headline
    const headlineSize = isWideCard ? 54 : 64;
    ctx.font = `700 ${headlineSize}px ${activeFont.display}`;
    ctx.fillStyle = palette.text;
    const headlineLines = wrapCanvasText(ctx, headline, textMaxW);
    for (const line of headlineLines.slice(0, 3)) {
      ctx.fillText(line, textAnchorX, cursorY);
      cursorY += headlineSize * 1.15;
    }

    cursorY += 16;

    // Subheadline
    if (subheadline.trim()) {
      const subSize = isWideCard ? 28 : 34;
      ctx.font = `600 ${subSize}px ${activeFont.body}`;
      ctx.fillStyle = palette.accent;
      const subLines = wrapCanvasText(ctx, subheadline, textMaxW);
      for (const line of subLines.slice(0, 3)) {
        ctx.fillText(line, textAnchorX, cursorY);
        cursorY += subSize * 1.28;
      }
      cursorY += 16;
    }

    // Details
    if (details.trim()) {
      const detSize = isWideCard ? 23 : 27;
      ctx.font = `400 ${detSize}px ${activeFont.body}`;
      ctx.fillStyle = palette.muted;
      const detLines = wrapCanvasText(ctx, details, textMaxW);
      for (const line of detLines.slice(0, 4)) {
        ctx.fillText(line, textAnchorX, cursorY);
        cursorY += detSize * 1.38;
      }
    }

    // Footer
    if (footerText.trim()) {
      const footSize = isWideCard ? 22 : 24;
      ctx.font = `600 ${footSize}px "JetBrains Mono", monospace`;
      ctx.fillStyle = palette.accent;
      ctx.fillText(footerText.trim(), textAnchorX, H - (isWideCard ? 74 : 92));
    }
  }, [
    activeCategory,
    activeFont,
    category,
    details,
    footerText,
    headline,
    layout,
    palette,
    photoBrightness,
    photoContrast,
    photoFrame,
    photoImg,
    photoOffsetX,
    photoOffsetY,
    photoOpacity,
    photoSaturation,
    photoZoom,
    subheadline,
  ]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `mlindos_${category}_design.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 2000);
    }, "image/png");
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5 pb-12 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-wider text-blue-700 dark:text-sky-400">
            TEMPLATE-BASED GRAPHICS &amp; PHOTO EDITOR
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            Creative Design Studio
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Create posters, logos, invitations, business cards, and social media
            graphics with custom photo editing and instant PNG download.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadPng}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap"
        >
          {downloaded ? (
            <>
              <Check className="h-4 w-4" />
              <span>PNG Downloaded</span>
            </>
          ) : (
            <>
              <Download className="h-4 w-4" />
              <span>Download PNG</span>
            </>
          )}
        </button>
      </div>

      {/* Clear Honest Distinction Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs leading-relaxed text-blue-950 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-sky-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-sky-400" />
        <p>
          <span className="font-semibold">
            Template-Based Design (100% Free):
          </span>{" "}
          This studio builds custom layouts, edits your uploaded photos, and
          exports high-resolution PNG graphics directly in your browser.
          Generating brand-new AI illustrations or photorealistic scenes from a
          text prompt requires a paid Gemini image model and is disabled here so
          no paid billing is ever required. Free AI text copy suggestions are
          available below.
        </p>
      </div>

      {/* Category Picker */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-subtle">
        {CATEGORIES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleCategoryChange(item.id)}
            className={`min-h-[44px] rounded-xl border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              category === item.id
                ? "border-blue-600 bg-blue-700 text-white dark:border-blue-500 dark:bg-blue-600"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Controls Column */}
        <div className="space-y-4 lg:col-span-6">
          {/* Free AI Copy Helper */}
          <section className="space-y-2.5 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-950 dark:text-white">
              Free AI Copy Helper (Text Only)
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={topicPrompt}
                onChange={(e) => setTopicPrompt(e.target.value)}
                placeholder="Describe your event, business, or post..."
                className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="button"
                onClick={() => void handleSuggestCopy()}
                disabled={!topicPrompt.trim() || isSuggestingCopy}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-500 dark:bg-blue-600 whitespace-nowrap shrink-0"
              >
                {isSuggestingCopy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>Write Copy</span>
              </button>
            </div>
            {copyError && (
              <p className="text-xs text-red-600 dark:text-red-400">
                {copyError}
              </p>
            )}
          </section>

          {/* Layout & Colours */}
          <section className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <h3 className="text-xs font-bold text-slate-600 dark:text-slate-400">
                Template Layout
              </h3>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {LAYOUTS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLayout(l.id)}
                    className={`min-h-[42px] rounded-xl border px-2 text-xs font-semibold transition-colors ${
                      layout === l.id
                        ? "border-blue-600 bg-blue-50 text-blue-800 dark:border-blue-400 dark:bg-blue-950/50 dark:text-sky-200"
                        : "border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-slate-600 dark:text-slate-400">
                Font Style ({activeFont.label})
              </h3>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {DESIGN_FONTS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFontId(f.id)}
                    className={`min-h-[40px] rounded-xl border px-2 text-xs font-semibold transition-colors ${
                      fontId === f.id
                        ? "border-blue-600 bg-blue-50 text-blue-800 dark:border-blue-400 dark:bg-blue-950/50 dark:text-sky-200"
                        : "border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-slate-600 dark:text-slate-400">
                Colour Palette ({palette.label})
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {DESIGN_PALETTES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPaletteId(p.id)}
                    aria-label={p.label}
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-2.5 text-xs font-medium ${
                      paletteId === p.id
                        ? "border-blue-600 bg-blue-50 text-slate-950 dark:border-blue-400 dark:bg-blue-950/50 dark:text-white"
                        : "border-slate-200 text-slate-700 dark:border-slate-800 dark:text-slate-300"
                    }`}
                  >
                    <span
                      className={`h-3.5 w-3.5 rounded-full ${p.swatchClass}`}
                    />
                    <span>{p.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Editable Text Fields */}
          <section className="space-y-2.5 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-950 dark:text-white">
              Design Text
            </h3>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Main Headline"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="text"
              value={subheadline}
              onChange={(e) => setSubheadline(e.target.value)}
              placeholder="Subheadline / Tagline"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <textarea
              rows={2}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Details, date, location, or description"
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="text"
              value={footerText}
              onChange={(e) => setFooterText(e.target.value)}
              placeholder="Footer, phone, or handle"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </section>

          {/* Photo Upload & Editor */}
          <section className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                Photo Upload &amp; Adjustments
              </h3>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <div className="flex items-center gap-2">
                {photoImg && (
                  <button
                    type="button"
                    onClick={() => setPhotoImg(null)}
                    aria-label="Remove uploaded photo"
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 px-2.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-slate-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-200 dark:text-slate-900"
                >
                  <ImagePlus className="h-4 w-4" />
                  <span>{photoImg ? "Change Photo" : "Upload Photo"}</span>
                </button>
              </div>
            </div>

            {photoImg && (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-3 gap-2">
                  {(["rounded", "circle", "backdrop"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPhotoFrame(mode)}
                      className={`min-h-[40px] rounded-xl border px-2 text-xs font-medium capitalize ${
                        photoFrame === mode
                          ? "border-blue-600 bg-blue-50 text-blue-800 dark:border-blue-400 dark:bg-blue-950/50 dark:text-sky-200"
                          : "border-slate-200 text-slate-700 dark:border-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {mode === "backdrop" ? "Full Backdrop" : mode}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-xs text-slate-600 dark:text-slate-400">
                    Brightness: {photoBrightness}%
                    <input
                      type="range"
                      min={50}
                      max={150}
                      value={photoBrightness}
                      onChange={(e) =>
                        setPhotoBrightness(Number(e.target.value))
                      }
                      className="mt-1 w-full accent-blue-600"
                    />
                  </label>
                  <label className="block text-xs text-slate-600 dark:text-slate-400">
                    Contrast: {photoContrast}%
                    <input
                      type="range"
                      min={50}
                      max={160}
                      value={photoContrast}
                      onChange={(e) => setPhotoContrast(Number(e.target.value))}
                      className="mt-1 w-full accent-blue-600"
                    />
                  </label>
                  <label className="block text-xs text-slate-600 dark:text-slate-400">
                    Saturation: {photoSaturation}%
                    <input
                      type="range"
                      min={0}
                      max={180}
                      value={photoSaturation}
                      onChange={(e) =>
                        setPhotoSaturation(Number(e.target.value))
                      }
                      className="mt-1 w-full accent-blue-600"
                    />
                  </label>
                  <label className="block text-xs text-slate-600 dark:text-slate-400">
                    Zoom: {photoZoom}%
                    <input
                      type="range"
                      min={80}
                      max={200}
                      value={photoZoom}
                      onChange={(e) => setPhotoZoom(Number(e.target.value))}
                      className="mt-1 w-full accent-blue-600"
                    />
                  </label>
                  <label className="block text-xs text-slate-600 dark:text-slate-400">
                    Horizontal Pan: {photoOffsetX}
                    <input
                      type="range"
                      min={-80}
                      max={80}
                      value={photoOffsetX}
                      onChange={(e) => setPhotoOffsetX(Number(e.target.value))}
                      className="mt-1 w-full accent-blue-600"
                    />
                  </label>
                  <label className="block text-xs text-slate-600 dark:text-slate-400">
                    Vertical Pan: {photoOffsetY}
                    <input
                      type="range"
                      min={-80}
                      max={80}
                      value={photoOffsetY}
                      onChange={(e) => setPhotoOffsetY(Number(e.target.value))}
                      className="mt-1 w-full accent-blue-600"
                    />
                  </label>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 sm:col-span-2">
                    Opacity: {photoOpacity}%
                    <input
                      type="range"
                      min={20}
                      max={100}
                      value={photoOpacity}
                      onChange={(e) => setPhotoOpacity(Number(e.target.value))}
                      className="mt-1 w-full accent-blue-600"
                    />
                  </label>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Live Canvas Preview */}
        <div className="lg:col-span-6">
          <div className="lg:sticky lg:top-4 space-y-3 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {activeCategory.label} Preview ({activeCategory.width} ×{" "}
                {activeCategory.height}px)
              </p>
              <button
                type="button"
                onClick={handleDownloadPng}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download PNG</span>
              </button>
            </div>

            <div className="flex items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 p-3 dark:border-slate-800 dark:bg-slate-950">
              <canvas
                ref={canvasRef}
                className="max-h-[540px] w-auto max-w-full rounded-xl shadow-md"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
