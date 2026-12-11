import { useState } from "react";
import {
  Bell,
  Brain,
  CalendarCheck2,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { MemoryItem, PlannerTask } from "../types/assistant";

interface PlannerMemoryStudioProps {
  tasks: PlannerTask[];
  onAddTask: (task: Omit<PlannerTask, "id" | "createdAt" | "completed">) => void;
  onAddMultipleTasks: (
    items: Omit<PlannerTask, "id" | "createdAt" | "completed">[]
  ) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  memories: MemoryItem[];
  memoryEnabled: boolean;
  onToggleMemoryEnabled: () => void;
  onAddMemory: (text: string, category: MemoryItem["category"]) => void;
  onDeleteMemory: (id: string) => void;
  onClearMemories: () => void;
  onAskAiAboutPlan: (prompt: string) => void;
}

export function PlannerMemoryStudio({
  tasks,
  onAddTask,
  onAddMultipleTasks,
  onToggleTask,
  onDeleteTask,
  memories,
  memoryEnabled,
  onToggleMemoryEnabled,
  onAddMemory,
  onDeleteMemory,
  onClearMemories,
  onAskAiAboutPlan,
}: PlannerMemoryStudioProps) {
  const [activeTab, setActiveTab] = useState<"planner" | "memory">("planner");

  // Planner state
  const [goalPrompt, setGoalPrompt] = useState("");
  const [timeframe, setTimeframe] = useState("This week");
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [newDueAt, setNewDueAt] = useState("");
  const [newPriority, setNewPriority] =
    useState<PlannerTask["priority"]>("medium");
  const [filterMode, setFilterMode] = useState<"all" | "active" | "done">(
    "active"
  );
  const [notifStatus, setNotifStatus] = useState<string>(() =>
    typeof Notification !== "undefined" ? Notification.permission : "unsupported"
  );

  // Memory state
  const [memoryInput, setMemoryInput] = useState("");
  const [memoryCategory, setMemoryCategory] =
    useState<MemoryItem["category"]>("profile");
  const [confirmClearMem, setConfirmClearMem] = useState(false);

  const handleGenerateAiPlan = async () => {
    const clean = goalPrompt.trim();
    if (!clean || isGeneratingPlan) return;

    setPlanError(null);
    setIsGeneratingPlan(true);
    try {
      const response = await fetch("/api/planner/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal: clean, timeframe }),
      });
      const data = (await response.json()) as {
        items?: {
          title: string;
          notes?: string;
          priority: PlannerTask["priority"];
        }[];
        error?: string;
      };
      if (!response.ok || !Array.isArray(data.items) || data.items.length === 0) {
        throw new Error(data.error || "Could not build plan steps right now.");
      }
      onAddMultipleTasks(
        data.items.map((it) => ({
          title: it.title,
          notes: it.notes,
          priority: it.priority,
        }))
      );
      setGoalPrompt("");
    } catch (err) {
      setPlanError(
        err instanceof Error ? err.message : "Failed to generate action steps."
      );
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTitle.trim();
    if (!clean) return;
    onAddTask({
      title: clean,
      notes: newNotes.trim() || undefined,
      dueAt: newDueAt || undefined,
      priority: newPriority,
    });
    setNewTitle("");
    setNewNotes("");
    setNewDueAt("");
    setNewPriority("medium");
  };

  const handleRequestNotifications = async () => {
    if (typeof Notification === "undefined") {
      setNotifStatus("unsupported");
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setNotifStatus(perm);
    } catch {
      setNotifStatus("denied");
    }
  };

  const handleCreateMemory = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = memoryInput.trim();
    if (!clean) return;
    onAddMemory(clean, memoryCategory);
    setMemoryInput("");
  };

  const visibleTasks = tasks.filter((t) => {
    if (filterMode === "active") return !t.completed;
    if (filterMode === "done") return t.completed;
    return true;
  });

  const activeCount = tasks.filter((t) => !t.completed).length;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 px-4 py-5 pb-12 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-wider text-blue-700 dark:text-sky-400">
            ON-DEVICE PRODUCTIVITY &amp; CONTEXT
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            Planner, Reminders &amp; Memory
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Organize action plans, schedule reminders, and optionally store
            personal context locally on your device.
          </p>
        </div>

        <div className="inline-flex rounded-2xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setActiveTab("planner")}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === "planner"
                ? "bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            <CalendarCheck2 className="h-3.5 w-3.5" />
            <span>Plans ({activeCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("memory")}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === "memory"
                ? "bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            <Brain className="h-3.5 w-3.5" />
            <span>Memory ({memories.length})</span>
          </button>
        </div>
      </div>

      {activeTab === "planner" ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: AI Plan Builder + Manual Reminder */}
          <div className="space-y-4 lg:col-span-5">
            <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#171A22] sm:p-5">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-blue-600 dark:text-sky-400" />
                <h3 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                  AI Action Plan Builder
                </h3>
              </div>
              <textarea
                rows={3}
                value={goalPrompt}
                onChange={(e) => setGoalPrompt(e.target.value)}
                placeholder="Describe a goal (e.g., Revise Grade 12 Maths Paper 1 in 5 days, or Launch my baking side business)"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-white"
              />
              <div className="flex items-center gap-2">
                <select
                  value={timeframe}
                  onChange={(e) => setTimeframe(e.target.value)}
                  aria-label="Plan timeframe"
                  className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <option value="Today">Today</option>
                  <option value="This week">This week</option>
                  <option value="This month">This month</option>
                  <option value="30-day plan">30-day plan</option>
                </select>
                <button
                  type="button"
                  onClick={() => void handleGenerateAiPlan()}
                  disabled={!goalPrompt.trim() || isGeneratingPlan}
                  className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-500 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  {isGeneratingPlan ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Building steps...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Generate Steps</span>
                    </>
                  )}
                </button>
              </div>
              {planError && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
                  {planError}
                </p>
              )}
            </div>

            <form
              onSubmit={handleCreateTask}
              className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#171A22] sm:p-5"
            >
              <h3 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                Add Task or Reminder
              </h3>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Task or reminder title..."
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-white"
              />
              <input
                type="text"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="Notes (optional)"
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="planner-due"
                    className="block text-[11px] font-medium text-slate-500 dark:text-slate-400"
                  >
                    Reminder date/time
                  </label>
                  <input
                    id="planner-due"
                    type="datetime-local"
                    value={newDueAt}
                    onChange={(e) => setNewDueAt(e.target.value)}
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="planner-priority"
                    className="block text-[11px] font-medium text-slate-500 dark:text-slate-400"
                  >
                    Priority
                  </label>
                  <select
                    id="planner-priority"
                    value={newPriority}
                    onChange={(e) =>
                      setNewPriority(e.target.value as PlannerTask["priority"])
                    }
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                disabled={!newTitle.trim()}
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-neutral-950 px-4 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 disabled:opacity-40 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
              >
                <Plus className="h-4 w-4" />
                <span>Add to Planner</span>
              </button>
            </form>
          </div>

          {/* Right: Checklist & Due Reminders */}
          <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#171A22] sm:p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-1.5">
                {(["active", "done", "all"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setFilterMode(mode)}
                    className={`min-h-[34px] rounded-xl px-3 text-xs font-semibold capitalize transition-colors ${
                      filterMode === mode
                        ? "bg-blue-600 text-white"
                        : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                {notifStatus !== "granted" && notifStatus !== "unsupported" && (
                  <button
                    type="button"
                    onClick={() => void handleRequestNotifications()}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Bell className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                    <span>Enable Alerts</span>
                  </button>
                )}
                {tasks.some((t) => !t.completed) && (
                  <button
                    type="button"
                    onClick={() => {
                      const summary = tasks
                        .filter((t) => !t.completed)
                        .slice(0, 10)
                        .map((t) => `- ${t.title}`)
                        .join("\n");
                      onAskAiAboutPlan(
                        `Here is my current planner checklist:\n${summary}\n\nHelp me prioritize these tasks step by step for today.`
                      );
                    }}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-blue-50 px-2.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-sky-300"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Coach Me</span>
                  </button>
                )}
              </div>
            </div>

            {visibleTasks.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                {tasks.length === 0
                  ? "No tasks yet. Use the AI Action Plan Builder or add a reminder on the left."
                  : "Nothing in this filter view."}
              </div>
            ) : (
              <div className="space-y-2">
                {visibleTasks.map((task) => {
                  const isDueSoonOrPast =
                    Boolean(task.dueAt) &&
                    !task.completed &&
                    new Date(task.dueAt!).getTime() <= Date.now() + 3600_000;
                  return (
                    <div
                      key={task.id}
                      className={`flex items-start gap-2.5 rounded-2xl border p-3 transition-colors ${
                        task.completed
                          ? "border-slate-200/70 bg-slate-50/70 opacity-70 dark:border-slate-800/70 dark:bg-slate-900/50"
                          : isDueSoonOrPast
                            ? "border-amber-300 bg-amber-50/60 dark:border-amber-800/70 dark:bg-amber-950/25"
                            : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/60"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        aria-label={
                          task.completed ? "Mark task incomplete" : "Complete task"
                        }
                        className="mt-0.5 flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center text-blue-600 dark:text-sky-400"
                      >
                        {task.completed ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Circle className="h-5 w-5" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p
                            className={`text-sm font-medium ${
                              task.completed
                                ? "line-through text-slate-500"
                                : "text-slate-900 dark:text-white"
                            }`}
                          >
                            {task.title}
                          </p>
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                              task.priority === "high"
                                ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                                : task.priority === "low"
                                  ? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                                  : "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-sky-300"
                            }`}
                          >
                            {task.priority}
                          </span>
                        </div>
                        {task.notes && (
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {task.notes}
                          </p>
                        )}
                        {task.dueAt && (
                          <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                            <Clock className="h-3 w-3 text-blue-600 dark:text-sky-400" />
                            <span>
                              {new Date(task.dueAt).toLocaleString(undefined, {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        aria-label={`Delete ${task.title}`}
                        className="flex min-h-[34px] min-w-[34px] shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Personal Memory (Opt-in & Privacy Protected) */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#171A22] sm:p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-sky-400">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
                  Personal Memory ({memoryEnabled ? "Enabled" : "Paused"})
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Saved strictly on this device. Automatically disabled during
                  Private Chats. You can edit or delete any item anytime.
                </p>
              </div>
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

          <form
            onSubmit={handleCreateMemory}
            className="flex flex-col gap-2.5 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#171A22] sm:flex-row sm:items-center sm:p-5"
          >
            <select
              value={memoryCategory}
              onChange={(e) =>
                setMemoryCategory(e.target.value as MemoryItem["category"])
              }
              aria-label="Memory category"
              className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="profile">Profile</option>
              <option value="study">Study</option>
              <option value="goal">Goal</option>
              <option value="preference">Preference</option>
            </select>
            <input
              type="text"
              value={memoryInput}
              onChange={(e) => setMemoryInput(e.target.value)}
              placeholder="e.g., I am preparing for Grade 12 Physical Sciences in isiZulu & English"
              className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-white"
            />
            <button
              type="submit"
              disabled={!memoryInput.trim()}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-40 dark:bg-blue-600 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Save Note</span>
            </button>
          </form>

          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#171A22] sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Saved Context Notes ({memories.length})
              </p>
              {memories.length > 0 &&
                (confirmClearMem ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmClearMem(false);
                        onClearMemories();
                      }}
                      className="min-h-[34px] rounded-xl bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-700"
                    >
                      Confirm Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearMem(false)}
                      className="min-h-[34px] rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearMem(true)}
                    className="min-h-[34px] rounded-xl px-2.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                  >
                    Clear All Memories
                  </button>
                ))}
            </div>

            {memories.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No personal notes saved yet. Add helpful facts above so the AI
                remembers your goals, subjects, or preferred style.
              </p>
            ) : (
              <div className="space-y-2">
                {memories.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <div className="min-w-0">
                      <span className="inline-block rounded-md bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-blue-700 dark:bg-blue-950/60 dark:text-sky-300">
                        {item.category}
                      </span>
                      <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
                        {item.text}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteMemory(item.id)}
                      aria-label={`Delete memory ${item.text}`}
                      className="flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
