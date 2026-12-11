import { useEffect, useRef, useState } from "react";
import {
  Atom,
  BookOpen,
  Briefcase,
  Calculator,
  CalendarCheck2,
  Camera,
  Check,
  Code2,
  Compass,
  FileBadge2,
  FileText,
  Globe2,
  ImagePlus,
  Languages,
  Lightbulb,
  Palette,
  Pencil,
  Scale,
  Settings,
  Shield,
  SquarePen,
  Trash2,
  X,
} from "lucide-react";
import {
  CREATOR_CREDIT,
  OFFICIAL_APP_NAME,
  STUDY_MODES,
} from "../constants/modes";
import type {
  AppWorkspaceView,
  ChatSession,
  StudyModeId,
} from "../types/assistant";
import { formatRelativeTime } from "../utils/storage";
import { BrandMark } from "./BrandMark";
import { CreatorAvatar } from "./CreatorAvatar";

interface SidebarDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  desktopVisible: boolean;
  activeWorkspace: AppWorkspaceView;
  onSelectWorkspace: (workspace: AppWorkspaceView) => void;
  sessions: ChatSession[];
  activeSessionId: string | null;
  isPrivateActive?: boolean;
  onSelectSession: (id: string) => void;
  onRenameSession: (id: string, title: string) => void;
  onDeleteSession: (id: string) => void;
  onNewChat: () => void;
  onNewPrivateChat: () => void;
  onOpenSettings: () => void;
  onOpenAbout: () => void;
}

export function getModeIcon(mode: StudyModeId) {
  switch (mode) {
    case "problem_solver":
      return Lightbulb;
    case "legal":
      return Scale;
    case "research":
      return Globe2;
    case "coding":
      return Code2;
    case "homework":
      return BookOpen;
    case "math":
      return Calculator;
    case "science":
      return Atom;
    case "language":
      return Languages;
    case "writing":
      return FileText;
    case "everyday":
    default:
      return Compass;
  }
}

export function SidebarDrawer({
  isOpen,
  onClose,
  desktopVisible,
  activeWorkspace,
  onSelectWorkspace,
  sessions,
  activeSessionId,
  isPrivateActive = false,
  onSelectSession,
  onRenameSession,
  onDeleteSession,
  onNewChat,
  onNewPrivateChat,
  onOpenSettings,
  onOpenAbout,
}: SidebarDrawerProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const renameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (editingId) {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    }
  }, [editingId]);

  const startRename = (session: ChatSession) => {
    setConfirmDeleteId(null);
    setEditingId(session.id);
    setDraftTitle(session.title);
  };

  const commitRename = (id: string) => {
    const cleaned = draftTitle.trim();
    if (cleaned) {
      onRenameSession(id, cleaned);
    }
    setEditingId(null);
    setDraftTitle("");
  };

  const cancelRename = () => {
    setEditingId(null);
    setDraftTitle("");
  };

  const navItems: {
    id: Exclude<AppWorkspaceView, "chat">;
    label: string;
    icon: typeof Camera;
  }[] = [
    { id: "planner", label: "Planner & Memory", icon: CalendarCheck2 },
    { id: "homework", label: "Homework Photo Solver", icon: Camera },
    { id: "cv", label: "Professional CV Creator", icon: FileBadge2 },
    { id: "jobs", label: "Job Assistant", icon: Briefcase },
    { id: "image", label: "Image Creator", icon: ImagePlus },
    { id: "design", label: "Design Studio", icon: Palette },
  ];

  const railContent = (
    <div className="flex h-full flex-col bg-[#F9F9FB] text-neutral-900 dark:bg-[#090A0D] dark:text-neutral-100">
      {/* Top Brand Header */}
      <div className="pt-safe flex h-14 shrink-0 items-center justify-between gap-2 px-3.5">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onClose();
          }}
          className="flex min-h-[40px] min-w-0 items-center gap-2.5 rounded-xl px-1.5 text-left transition-colors hover:bg-neutral-200/60 dark:hover:bg-neutral-800/60"
        >
          <BrandMark size="sm" />
          <div className="min-w-0">
            <p className="truncate font-display text-[13px] font-semibold tracking-tight text-neutral-950 dark:text-white">
              {OFFICIAL_APP_NAME}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close side menu"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-neutral-500 transition-colors hover:bg-neutral-200/70 dark:text-neutral-400 dark:hover:bg-neutral-800 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary New Chat + Private Chat Actions */}
      <div className="flex items-center gap-1.5 px-3 pb-2">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onClose();
          }}
          className={`flex min-h-[44px] flex-1 items-center gap-2.5 rounded-xl px-3 text-sm font-medium transition-colors ${
            activeWorkspace === "chat" && !activeSessionId && !isPrivateActive
              ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-950"
              : "text-neutral-700 hover:bg-neutral-200/60 dark:text-neutral-200 dark:hover:bg-neutral-800/70"
          }`}
        >
          <SquarePen className="h-4 w-4 shrink-0 text-blue-500 dark:text-blue-600" />
          <span className="truncate">New Chat</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onNewPrivateChat();
            onClose();
          }}
          title="Temporary Private Chat (not saved)"
          aria-label="Start Private Chat"
          className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors ${
            isPrivateActive && activeWorkspace === "chat"
              ? "border-blue-600 bg-blue-600 text-white"
              : "border-neutral-200/80 bg-white text-neutral-600 hover:border-blue-500/50 hover:text-blue-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:text-sky-400"
          }`}
        >
          <Shield className="h-4 w-4" />
        </button>
      </div>

      {/* Tools + Chat History */}
      <div className="scrollbar-subtle flex-1 space-y-5 overflow-y-auto px-3 py-2">
        {/* Tools Navigation */}
        <nav aria-label="Mlindos Studios" className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isSelected = activeWorkspace === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectWorkspace(item.id);
                  onClose();
                }}
                className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm transition-colors ${
                  isSelected
                    ? "bg-blue-600 font-medium text-white dark:bg-blue-600"
                    : "font-normal text-neutral-700 hover:bg-neutral-200/60 dark:text-neutral-300 dark:hover:bg-neutral-800/70"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isSelected
                      ? "text-white"
                      : "text-neutral-500 dark:text-neutral-400"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Chat History */}
        <div>
          <p className="px-3 pb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            Chat History
          </p>
          {sessions.length === 0 ? (
            <p className="px-3 py-1.5 text-xs text-slate-400 dark:text-slate-500">
              No saved chats yet
            </p>
          ) : (
            <div className="space-y-1">
              {sessions.map((session) => {
                const isSelected =
                  activeWorkspace === "chat" && session.id === activeSessionId;
                const modeLabel =
                  STUDY_MODES.find((m) => m.id === session.mode)?.shortLabel ??
                  "Chat";
                const isEditing = editingId === session.id;
                const isConfirmingDelete = confirmDeleteId === session.id;

                if (isEditing) {
                  return (
                    <form
                      key={session.id}
                      onSubmit={(e) => {
                        e.preventDefault();
                        commitRename(session.id);
                      }}
                      className="flex items-center gap-1 rounded-xl border border-blue-500/60 bg-white px-2 py-1.5 dark:bg-slate-900"
                    >
                      <input
                        ref={renameInputRef}
                        type="text"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Escape") {
                            e.preventDefault();
                            cancelRename();
                          }
                        }}
                        aria-label={`Rename ${session.title}`}
                        className="min-h-[36px] min-w-0 flex-1 bg-transparent px-1.5 text-sm text-slate-900 focus:outline-none dark:text-white"
                        maxLength={80}
                      />
                      <button
                        type="submit"
                        aria-label="Save conversation name"
                        className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={cancelRename}
                        aria-label="Cancel rename"
                        className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </form>
                  );
                }

                if (isConfirmingDelete) {
                  return (
                    <div
                      key={session.id}
                      className="rounded-xl border border-red-200 bg-red-50/90 p-2.5 dark:border-red-900/60 dark:bg-red-950/35"
                    >
                      <p className="truncate text-xs font-medium text-red-900 dark:text-red-200">
                        Delete &ldquo;{session.title}&rdquo;?
                      </p>
                      <div className="mt-2 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteSession(session.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[36px] flex-1 rounded-lg bg-red-600 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-red-700"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[36px] flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={session.id}
                    className={`group flex items-center gap-0.5 rounded-xl transition-colors ${
                      isSelected
                        ? "bg-slate-200/80 dark:bg-slate-800"
                        : "hover:bg-slate-200/50 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSession(session.id);
                        onClose();
                      }}
                      className="min-h-[44px] min-w-0 flex-1 px-3 py-2 text-left"
                    >
                      <p className="truncate text-sm text-slate-800 dark:text-slate-200">
                        {session.title}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {modeLabel} · {formatRelativeTime(session.updatedAt)}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => startRename(session)}
                      aria-label={`Rename ${session.title}`}
                      title="Rename chat"
                      className="flex min-h-[38px] min-w-[36px] items-center justify-center rounded-lg text-slate-400 opacity-80 transition-colors hover:bg-slate-200/80 hover:text-slate-800 dark:hover:bg-slate-700 dark:hover:text-white sm:opacity-0 sm:group-hover:opacity-100"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setConfirmDeleteId(session.id);
                      }}
                      aria-label={`Delete ${session.title}`}
                      title="Delete chat"
                      className="flex min-h-[38px] min-w-[36px] items-center justify-center rounded-lg text-slate-400 opacity-80 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 sm:opacity-0 sm:group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Settings & About Mlindos MR AI */}
      <div className="border-t border-slate-200/80 p-3 pb-safe space-y-1 dark:border-slate-800/80">
        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onClose();
          }}
          className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-200/60 dark:text-slate-200 dark:hover:bg-slate-800/70"
        >
          <Settings className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
          <span className="truncate">Settings</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenAbout();
            onClose();
          }}
          className="flex min-h-[48px] w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left transition-colors hover:bg-slate-200/60 dark:hover:bg-slate-800/70"
        >
          <CreatorAvatar size="xs" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
              About Mlindos MR AI
            </p>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {CREATOR_CREDIT}
            </p>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Rail */}
      {desktopVisible && (
        <aside className="hidden w-72 shrink-0 border-r border-slate-200/80 dark:border-slate-800/80 lg:block">
          {railContent}
        </aside>
      )}

      {/* Mobile Slide-Over Drawer */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs"
            onClick={onClose}
          />
          <aside className="relative z-10 h-full w-[82vw] max-w-[304px] border-r border-slate-200 shadow-2xl dark:border-slate-800">
            {railContent}
          </aside>
        </div>
      )}
    </>
  );
}
