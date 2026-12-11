import { useRef, useState, type ChangeEvent } from "react";
import {
  Camera,
  Check,
  Copy,
  ImagePlus,
  Loader2,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  X,
} from "lucide-react";
import type { ImageAttachment, VoiceId } from "../types/assistant";
import type { ReadAloudStatus } from "../hooks/useReadAloud";
import { compressImageFile } from "../utils/storage";
import { MarkdownMessage } from "./MarkdownMessage";

const SUBJECT_OPTIONS = [
  "Mathematics",
  "Physical Sciences / Physics",
  "Chemistry",
  "Life Sciences / Biology",
  "English & Languages",
  "Accounting & Business",
  "History & Geography",
  "Other School Subject",
];

interface PhotoHomeworkSolverProps {
  selectedVoiceName: string;
  activeReadId: string | null;
  readStatus: ReadAloudStatus;
  onPlayReadAloud: (id: string, text: string, overrideVoiceId?: VoiceId) => Promise<void>;
}

export function PhotoHomeworkSolver({
  selectedVoiceName,
  activeReadId,
  readStatus,
  onPlayReadAloud,
}: PhotoHomeworkSolverProps) {
  const [subject, setSubject] = useState(SUBJECT_OPTIONS[0]);
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<ImageAttachment | null>(null);
  const [solution, setSolution] = useState("");
  const [isSolving, setIsSolving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const handlePhotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a photo or image file.");
      return;
    }

    try {
      setError(null);
      const compressed = await compressImageFile(file);
      setPhoto(compressed);
      setSolution("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load photo.");
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsSolving(false);
  };

  const handleSolve = async () => {
    if (!photo || isSolving) return;

    setError(null);
    setSolution("");
    setIsSolving(true);

    const controller = new AbortController();
    abortRef.current = controller;
    let accumulated = "";

    try {
      const response = await fetch("/api/homework/solve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          subject,
          note: note.trim(),
          image: {
            mimeType: photo.mimeType,
            data: photo.data,
          },
        }),
      });

      if (!response.ok || !response.body) {
        const errJson = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(
          errJson?.error || "Could not analyze the homework photo."
        );
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const blocks = buffer.split("\n\n");
        buffer = blocks.pop() ?? "";

        for (const block of blocks) {
          const trimmed = block.trim();
          if (!trimmed.startsWith("data:")) continue;
          const jsonText = trimmed.slice(5).trim();
          if (!jsonText) continue;

          const event = JSON.parse(jsonText) as {
            type?: string;
            text?: string;
            message?: string;
          };
          if (event.type === "delta" && event.text) {
            accumulated += event.text;
            setSolution(accumulated);
          } else if (event.type === "error") {
            throw new Error(
              event.message || "Could not solve the homework photo."
            );
          }
        }
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while reading the homework photo."
        );
      }
    } finally {
      abortRef.current = null;
      setIsSolving(false);
    }
  };

  const handleCopy = async () => {
    if (!solution) return;
    try {
      await navigator.clipboard.writeText(solution);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const readId = "homework-solver-result";
  const isReading = activeReadId === readId && readStatus === "playing";
  const isLoadingRead = activeReadId === readId && readStatus === "loading";

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-5 pb-12 sm:px-6 sm:py-8">
      <div>
        <p className="font-mono text-[11px] font-semibold tracking-wider text-blue-700 dark:text-sky-400">
          STEP-BY-STEP STUDY TUTOR
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
          Photo Homework Solver
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Take a picture or upload a question from Maths, Science, or any school
          subject. Unreadable text is never guessed—if a photo is blurry, you
          will be asked for a clearer shot.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Capture & Controls */}
        <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5 lg:col-span-5">
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handlePhotoSelect}
            className="hidden"
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoSelect}
            className="hidden"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-blue-700 px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap"
            >
              <Camera className="h-4 w-4 shrink-0" />
              <span>Take Photo</span>
            </button>

            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <ImagePlus className="h-4 w-4 shrink-0" />
              <span>Upload Image</span>
            </button>
          </div>

          {photo ? (
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-950/5 dark:border-slate-800 dark:bg-slate-950/60">
              <img
                src={photo.previewUrl}
                alt="Selected homework question"
                referrerPolicy="no-referrer"
                className="max-h-72 w-full object-contain"
              />
              <button
                type="button"
                onClick={() => {
                  setPhoto(null);
                  setSolution("");
                }}
                aria-label="Remove homework photo"
                className="absolute top-2 right-2 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-slate-900/80 text-white hover:bg-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex min-h-[170px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-5 text-center dark:border-slate-700 dark:bg-slate-800/40">
              <Camera className="h-7 w-7 text-slate-400" />
              <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                No question photo yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Keep the page flat, bright, and uncropped for best accuracy.
              </p>
            </div>
          )}

          <div>
            <label
              htmlFor="homework-subject"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-400"
            >
              Subject
            </label>
            <select
              id="homework-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {SUBJECT_OPTIONS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="homework-note"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-400"
            >
              Extra question or part number (optional)
            </label>
            <input
              id="homework-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Solve question 3(b) only"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
              {error}
            </div>
          )}

          {isSolving ? (
            <button
              type="button"
              onClick={handleStop}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-slate-200 dark:text-slate-900"
            >
              <Square className="h-4 w-4 fill-current" />
              <span>Stop Solving</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleSolve()}
              disabled={!photo}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-500 dark:bg-blue-600 dark:hover:bg-blue-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
            >
              <Sparkles className="h-4 w-4" />
              <span>Read &amp; Solve Step by Step</span>
            </button>
          )}
        </div>

        {/* Right: Step-by-Step Solution */}
        <div className="flex flex-col rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
            <h3 className="font-display text-base font-bold text-slate-950 dark:text-white">
              Step-by-Step Solution
            </h3>

            {solution.trim().length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void onPlayReadAloud(readId, solution)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
                >
                  {isLoadingRead ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : isReading ? (
                    <Square className="h-3.5 w-3.5 fill-current" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {isReading ? "Stop" : `Listen (${selectedVoiceName})`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          <div className="mt-4 flex-1">
            {isSolving && !solution ? (
              <div className="flex items-center gap-2.5 py-8 text-sm text-slate-500 dark:text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                <span>Reading your photo and preparing step-by-step calculations...</span>
              </div>
            ) : solution ? (
              <div className="space-y-4">
                <MarkdownMessage content={solution} />
                {!isSolving && (
                  <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-xs font-semibold text-blue-700 hover:bg-blue-50 dark:text-sky-400 dark:hover:bg-blue-950/40"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Upload a clearer or next question photo</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                Upload or capture a question photo on the left, then tap{" "}
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Read &amp; Solve Step by Step
                </span>
                .
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
