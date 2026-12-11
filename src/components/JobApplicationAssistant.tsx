import { useRef, useState } from "react";
import {
  Briefcase,
  Check,
  Copy,
  FileCheck2,
  FileText,
  HelpCircle,
  Loader2,
  MessageSquareText,
  Sparkles,
  Square,
  Upload,
  Volume2,
} from "lucide-react";
import { formatCvAsPlainText, loadCvData } from "../constants/cvThemes";
import type { ReadAloudStatus } from "../hooks/useReadAloud";
import type { VoiceId } from "../types/assistant";
import { MarkdownMessage } from "./MarkdownMessage";

type JobTaskId =
  | "cover_letter"
  | "application_prep"
  | "improve_cv"
  | "interview_prep"
  | "understand_ad";

const JOB_TASKS: {
  id: JobTaskId;
  label: string;
  description: string;
  icon: typeof FileText;
}[] = [
  {
    id: "cover_letter",
    label: "Cover Letter",
    description: "Write an honest, tailored cover letter from your real background.",
    icon: FileText,
  },
  {
    id: "application_prep",
    label: "Prepare Application",
    description: "Get a clear checklist of documents, fit, and submission steps.",
    icon: FileCheck2,
  },
  {
    id: "improve_cv",
    label: "Improve CV",
    description: "Sharpen wording and clarity without inventing credentials.",
    icon: Briefcase,
  },
  {
    id: "interview_prep",
    label: "Interview Practice",
    description: "Practice realistic questions and get honest answer coaching.",
    icon: MessageSquareText,
  },
  {
    id: "understand_ad",
    label: "Understand Job Ad",
    description: "Break down requirements, duties, and questions to ask.",
    icon: HelpCircle,
  },
];

interface JobApplicationAssistantProps {
  selectedVoiceName: string;
  activeReadId: string | null;
  readStatus: ReadAloudStatus;
  onPlayReadAloud: (
    id: string,
    text: string,
    overrideVoiceId?: VoiceId
  ) => Promise<void>;
}

export function JobApplicationAssistant({
  selectedVoiceName,
  activeReadId,
  readStatus,
  onPlayReadAloud,
}: JobApplicationAssistantProps) {
  const [task, setTask] = useState<JobTaskId>("cover_letter");
  const [role, setRole] = useState("");
  const [company, setCompany] = useState("");
  const [jobAd, setJobAd] = useState("");
  const [background, setBackground] = useState("");
  const [userAnswer, setUserAnswer] = useState("");
  const [result, setResult] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [loadedCvNotice, setLoadedCvNotice] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  const handleLoadFromCv = () => {
    const savedCv = loadCvData();
    const formatted = formatCvAsPlainText(savedCv);
    if (!formatted.trim()) {
      setError(
        "Your CV Creator draft is still empty. Fill in some details in CV Creator or type your real background below."
      );
      return;
    }
    setError(null);
    setBackground(formatted);
    setLoadedCvNotice(true);
    setTimeout(() => setLoadedCvNotice(false), 2200);
  };

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsLoading(false);
  };

  const handleRun = async () => {
    if (isLoading) return;
    setError(null);
    setResult("");
    setIsLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;
    let accumulated = "";

    try {
      const response = await fetch("/api/jobs/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          task,
          role,
          company,
          jobAd,
          background,
          userAnswer: task === "interview_prep" ? userAnswer : "",
        }),
      });

      if (!response.ok || !response.body) {
        const errJson = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(
          errJson?.error || "Could not prepare job application assistance."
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
            setResult(accumulated);
          } else if (event.type === "error") {
            throw new Error(event.message || "Job assistant request failed.");
          }
        }
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) {
        setError(
          err instanceof Error ? err.message : "Could not generate guidance."
        );
      }
    } finally {
      abortRef.current = null;
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const activeTaskMeta =
    JOB_TASKS.find((t) => t.id === task) ?? JOB_TASKS[0];
  const readId = "job-assistant-result";
  const isReading = activeReadId === readId && readStatus === "playing";
  const isLoadingRead = activeReadId === readId && readStatus === "loading";

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 px-4 py-5 pb-12 sm:px-6 sm:py-8">
      <div>
        <p className="font-mono text-[11px] font-semibold tracking-wider text-blue-700 dark:text-sky-400">
          HONEST CAREER &amp; INTERVIEW COACHING
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
          Job Application Assistant
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Write tailored cover letters, review your CV, practice interviews, and
          understand job adverts. We never invent fake qualifications or
          experience.
        </p>
      </div>

      {/* Task Selector */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-subtle">
        {JOB_TASKS.map((item) => {
          const Icon = item.icon;
          const active = task === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTask(item.id)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? "border-blue-600 bg-blue-700 text-white dark:border-blue-500 dark:bg-blue-600"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Form */}
        <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5 lg:col-span-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {activeTaskMeta.description}
          </p>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Target Job Title (e.g. Junior Sales Clerk)"
              className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Company / Organisation (optional)"
              className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label
              htmlFor="job-ad-input"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-400"
            >
              Job Advertisement / Requirements
            </label>
            <textarea
              id="job-ad-input"
              rows={4}
              value={jobAd}
              onChange={(e) => setJobAd(e.target.value)}
              placeholder="Paste the job advert or key duties here..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="job-bg-input"
                className="text-xs font-semibold text-slate-600 dark:text-slate-400"
              >
                Your Real CV / Qualifications / Experience
              </label>
              <button
                type="button"
                onClick={handleLoadFromCv}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-sky-300 whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>
                  {loadedCvNotice ? "Loaded from CV!" : "Load My CV Info"}
                </span>
              </button>
            </div>
            <textarea
              id="job-bg-input"
              rows={4}
              value={background}
              onChange={(e) => setBackground(e.target.value)}
              placeholder="Paste your CV or list your real schooling, skills, and work history..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          {task === "interview_prep" && (
            <div>
              <label
                htmlFor="job-answer-input"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-400"
              >
                Your Practice Answer (optional — get feedback)
              </label>
              <textarea
                id="job-answer-input"
                rows={3}
                value={userAnswer}
                onChange={(e) => setUserAnswer(e.target.value)}
                placeholder="Type how you would answer 'Tell me about yourself' or another question..."
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
              {error}
            </div>
          )}

          {isLoading ? (
            <button
              type="button"
              onClick={handleStop}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white dark:bg-slate-200 dark:text-slate-900"
            >
              <Square className="h-4 w-4 fill-current" />
              <span>Stop</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleRun()}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <Sparkles className="h-4 w-4" />
              <span>Generate {activeTaskMeta.label}</span>
            </button>
          )}
        </div>

        {/* Output */}
        <div className="flex flex-col rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
            <h3 className="font-display text-base font-bold text-slate-950 dark:text-white">
              {activeTaskMeta.label} Result
            </h3>

            {result.trim().length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void onPlayReadAloud(readId, result)}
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
            {isLoading && !result ? (
              <div className="flex items-center gap-2.5 py-8 text-sm text-slate-500 dark:text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                <span>Preparing honest, tailored guidance...</span>
              </div>
            ) : result ? (
              <MarkdownMessage content={result} />
            ) : (
              <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                Enter your job advert or background details on the left and tap{" "}
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Generate {activeTaskMeta.label}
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
