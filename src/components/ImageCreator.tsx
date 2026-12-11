import { useMemo, useState } from "react";
import {
  Check,
  Download,
  ImagePlus,
  Info,
  Loader2,
  Sparkles,
} from "lucide-react";

const STYLES = [
  "Clean Modern Vector",
  "Minimalist Geometric",
  "Educational Diagram Art",
  "Bold Poster Illustration",
];

const QUICK_IDEAS = [
  "Sunrise over South African hills with clean geometric rays",
  "Minimalist study desk with laptop, notebook, and coffee cup",
  "Glowing blue globe connected with clean technology lines",
  "Atom orbit and open science book emblem on deep navy",
];

export function ImageCreator() {
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState(STYLES[0]);
  const [aspectRatio, setAspectRatio] = useState<"1:1" | "4:3" | "3:4">("1:1");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    title: string;
    caption: string;
    svg: string;
    viewBox: string;
  } | null>(null);
  const [downloadedType, setDownloadedType] = useState<"png" | "svg" | null>(
    null
  );

  const svgDataUrl = useMemo(() => {
    if (!result?.svg) return null;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(result.svg)}`;
  }, [result]);

  const handleGenerate = async (overridePrompt?: string) => {
    const activePrompt = (overridePrompt ?? prompt).trim();
    if (!activePrompt || isGenerating) return;
    if (overridePrompt) setPrompt(overridePrompt);

    setError(null);
    setIsGenerating(true);
    try {
      const response = await fetch("/api/image-creator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: activePrompt,
          style,
          aspectRatio,
        }),
      });
      const data = (await response.json()) as {
        title?: string;
        caption?: string;
        svg?: string;
        viewBox?: string;
        error?: string;
      };
      if (!response.ok || !data.svg) {
        throw new Error(data.error || "Could not create illustration.");
      }
      setResult({
        title: data.title || "Vector Artwork",
        caption: data.caption || activePrompt,
        svg: data.svg,
        viewBox: data.viewBox || "0 0 800 800",
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create illustration."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadSvg = () => {
    if (!result?.svg) return;
    const blob = new Blob([result.svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "mlindos_vector_art.svg";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDownloadedType("svg");
    setTimeout(() => setDownloadedType(null), 1800);
  };

  const handleDownloadPng = () => {
    if (!svgDataUrl) return;
    const width = aspectRatio === "3:4" ? 900 : 1200;
    const height =
      aspectRatio === "4:3" ? 900 : aspectRatio === "3:4" ? 1200 : 1200;

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "mlindos_image_creator.png";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setDownloadedType("png");
        setTimeout(() => setDownloadedType(null), 1800);
      }, "image/png");
    };
    img.src = svgDataUrl;
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 px-4 py-5 pb-12 sm:px-6 sm:py-8">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
          Image Creator
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Describe a scene, study graphic, or emblem to generate clean vector
          artwork you can download as PNG or SVG.
        </p>
      </div>

      {/* Honest Free-Tier Capability Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200/80 bg-blue-50/70 px-4 py-3 text-xs leading-relaxed text-blue-950 dark:border-blue-900/60 dark:bg-blue-950/35 dark:text-sky-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-sky-400" />
        <p>
          <span className="font-semibold">
            Free Vector Artwork Generator:
          </span>{" "}
          This tool uses the free-tier Gemini model to compose clean SVG vector
          illustrations and export PNG files. Photorealistic AI image models
          require a paid billing plan and remain turned off. For posters, cards,
          and photo editing, open <span className="font-medium">Design Studio</span>.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Controls */}
        <div className="space-y-4 lg:col-span-5">
          <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#191C24] sm:p-5">
            <div>
              <label
                htmlFor="img-creator-prompt"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Describe what you want to draw
              </label>
              <textarea
                id="img-creator-prompt"
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g., Clean geometric sunrise behind modern African city skyline in black and electric blue"
                className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-white dark:focus:border-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="img-creator-style"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Illustration Style
              </label>
              <select
                id="img-creator-style"
                value={style}
                onChange={(e) => setStyle(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {STYLES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Aspect Ratio
              </p>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(["1:1", "4:3", "3:4"] as const).map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setAspectRatio(ratio)}
                    className={`min-h-[42px] rounded-xl border text-xs font-semibold transition-colors ${
                      aspectRatio === ratio
                        ? "border-blue-600 bg-blue-50 text-blue-800 dark:border-blue-500 dark:bg-blue-950/50 dark:text-sky-200"
                        : "border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={() => void handleGenerate()}
              disabled={!prompt.trim() || isGenerating}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-blue-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-500 dark:bg-blue-600 dark:hover:bg-blue-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Creating artwork...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Create Artwork</span>
                </>
              )}
            </button>
          </div>

          <div className="space-y-1.5">
            <p className="px-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              Try an idea
            </p>
            {QUICK_IDEAS.map((idea) => (
              <button
                key={idea}
                type="button"
                onClick={() => void handleGenerate(idea)}
                disabled={isGenerating}
                className="flex min-h-[42px] w-full items-center rounded-xl border border-slate-200/80 bg-white px-3.5 py-2 text-left text-xs text-slate-700 transition-colors hover:border-blue-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#191C24] dark:text-slate-300 dark:hover:border-blue-700"
              >
                {idea}
              </button>
            ))}
          </div>
        </div>

        {/* Canvas Preview */}
        <div className="lg:col-span-7">
          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#191C24] sm:p-5">
            {result && svgDataUrl ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                      {result.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {result.caption}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadSvg}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0"
                    >
                      {downloadedType === "svg" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      <span>SVG</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadPng}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
                    >
                      {downloadedType === "png" ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      <span>Download PNG</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#11141B]">
                  <img
                    src={svgDataUrl}
                    alt={result.title}
                    referrerPolicy="no-referrer"
                    className="max-h-[480px] w-auto max-w-full rounded-xl shadow-sm"
                  />
                </div>
              </div>
            ) : (
              <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center dark:border-slate-800 dark:bg-[#13161E]">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-sky-400">
                  <ImagePlus className="h-6 w-6" />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                  Your artwork preview appears here
                </p>
                <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                  Describe an illustration on the left or tap a quick idea to
                  create downloadable vector art.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
