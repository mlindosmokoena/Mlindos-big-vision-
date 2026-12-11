import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import {
  ArrowLeft,
  ArrowUp,
  AudioLines,
  Bell,
  Briefcase,
  CalendarCheck2,
  Camera,
  Check,
  Copy,
  ExternalLink,
  FileBadge2,
  FileCode2,
  FileText,
  Globe2,
  ImagePlus,
  Loader2,
  Menu,
  Mic,
  Moon,
  Palette,
  PanelLeft,
  Paperclip,
  Pencil,
  RotateCcw,
  Shield,
  Square,
  SquarePen,
  Sun,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { AboutMlindosModal } from "./components/AboutMlindosModal";
import { BrandMark } from "./components/BrandMark";
import { CreativeDesignStudio } from "./components/CreativeDesignStudio";
import { CreatorAvatar } from "./components/CreatorAvatar";
import { CvCreator } from "./components/CvCreator";
import { ImageCreator } from "./components/ImageCreator";
import { JobApplicationAssistant } from "./components/JobApplicationAssistant";
import { LiveVoiceModal } from "./components/LiveVoiceModal";
import { MarkdownMessage } from "./components/MarkdownMessage";
import { PhotoHomeworkSolver } from "./components/PhotoHomeworkSolver";
import { PlannerMemoryStudio } from "./components/PlannerMemoryStudio";
import { SettingsModal } from "./components/SettingsModal";
import { SidebarDrawer } from "./components/SidebarDrawer";
import {
  CREATOR_CREDIT,
  LANGUAGE_OPTIONS,
  OFFICIAL_APP_NAME,
  STUDY_MODES,
  VOICE_OPTIONS,
} from "./constants/modes";
import { useLiveVoiceConversation } from "./hooks/useLiveVoiceConversation";
import { useReadAloud } from "./hooks/useReadAloud";
import { useVoiceInput } from "./hooks/useVoiceInput";
import type {
  AppWorkspaceView,
  ChatMessage,
  ChatSession,
  ComposerAttachment,
  MemoryItem,
  PlannerTask,
  SourceReference,
  StudyModeId,
  VoiceId,
} from "./types/assistant";
import {
  compressImageFile,
  exportAllLocalData,
  formatFileSize,
  formatRelativeTime,
  isSupportedTextOrCodeFile,
  loadMemories,
  loadPlannerTasks,
  loadPreferences,
  loadSessions,
  readPdfFile,
  readTextOrDataFile,
  saveMemories,
  savePlannerTasks,
  savePreferences,
  saveSessions,
  wipeAllLocalData,
} from "./utils/storage";

const PRIVATE_SESSION_ID = "private-ephemeral-session";

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function isSafeHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test((url || "").trim());
}

const WELCOME_CARDS: { title: string; prompt: string; mode: StudyModeId }[] = [
  {
    title: "Real-Life Problem Solver",
    prompt:
      "I need a realistic, step-by-step action plan to grow a small side business while managing expenses",
    mode: "problem_solver",
  },
  {
    title: "South African Law Info",
    prompt:
      "What are my consumer rights under the South African Consumer Protection Act if a product is faulty?",
    mode: "legal",
  },
  {
    title: "Live Web Research",
    prompt:
      "Research recent public facts on renewable solar energy growth in South Africa with sources",
    mode: "research",
  },
  {
    title: "About Mlindos AI",
    prompt: "Who created MLINDOS INTELLIGENCE AI?",
    mode: "everyday",
  },
];

export default function App() {
  const initialPrefs = useMemo(() => loadPreferences(), []);
  const [sessions, setSessions] = useState<ChatSession[]>(() => loadSessions());
  const [activeSessionId, setActiveSessionId] = useState<string | null>(() => {
    const saved = loadSessions();
    return saved.length > 0 ? saved[0].id : null;
  });
  const [isPrivateMode, setIsPrivateMode] = useState(false);
  const [privateSession, setPrivateSession] = useState<ChatSession | null>(null);

  const [activeMode, setActiveMode] = useState<StudyModeId>(() => {
    const saved = loadSessions();
    return saved.length > 0 ? saved[0].mode : "everyday";
  });

  const [voiceId, setVoiceId] = useState<VoiceId>(initialPrefs.voiceId);
  const [playbackRate, setPlaybackRate] = useState<number>(
    initialPrefs.playbackRate
  );
  const [autoRead, setAutoRead] = useState<boolean>(initialPrefs.autoRead);
  const [theme, setTheme] = useState<"light" | "dark">(initialPrefs.theme);
  const [preferredLanguage, setPreferredLanguage] = useState<string>(
    initialPrefs.preferredLanguage
  );
  const [memoryEnabled, setMemoryEnabled] = useState<boolean>(
    initialPrefs.memoryEnabled
  );
  const [webResearchDefault, setWebResearchDefault] = useState<boolean>(
    initialPrefs.webResearchDefault
  );
  const [webResearchThisTurn, setWebResearchThisTurn] = useState<boolean>(
    initialPrefs.webResearchDefault
  );

  const [memories, setMemories] = useState<MemoryItem[]>(() => loadMemories());
  const [plannerTasks, setPlannerTasks] = useState<PlannerTask[]>(() =>
    loadPlannerTasks()
  );
  const [dismissedDueIds, setDismissedDueIds] = useState<string[]>([]);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const notifiedTaskIdsRef = useRef<Set<string>>(new Set());

  const [input, setInput] = useState("");
  const [attachment, setAttachment] = useState<ComposerAttachment | null>(null);
  const [isAttachMenuOpen, setIsAttachMenuOpen] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [uiNotice, setUiNotice] = useState<string | null>(null);

  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState("");
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [desktopSidebarVisible, setDesktopSidebarVisible] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);
  const [activeWorkspace, setActiveWorkspace] =
    useState<AppWorkspaceView>("chat");

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const textInputRef = useRef<HTMLInputElement | null>(null);
  const attachMenuContainerRef = useRef<HTMLDivElement | null>(null);
  const streamAbortRef = useRef<AbortController | null>(null);
  const inputRef = useRef(input);
  inputRef.current = input;

  const activeSession = useMemo(() => {
    if (isPrivateMode) {
      return privateSession;
    }
    return sessions.find((s) => s.id === activeSessionId) ?? null;
  }, [isPrivateMode, privateSession, sessions, activeSessionId]);

  const currentModeObj = useMemo(
    () => STUDY_MODES.find((m) => m.id === activeMode) ?? STUDY_MODES[0],
    [activeMode]
  );

  const activeVoiceObj = useMemo(
    () => VOICE_OPTIONS.find((v) => v.id === voiceId) ?? VOICE_OPTIONS[0],
    [voiceId]
  );

  const activeSpeechLang = useMemo(() => {
    return (
      LANGUAGE_OPTIONS.find((l) => l.id === preferredLanguage)?.speechLang ??
      "en-ZA"
    );
  }, [preferredLanguage]);

  // Sync theme on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  // Persist saved sessions, preferences, memories, and planner tasks
  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    savePreferences({
      voiceId,
      playbackRate,
      autoRead,
      theme,
      preferredLanguage,
      memoryEnabled,
      webResearchDefault,
    });
  }, [
    voiceId,
    playbackRate,
    autoRead,
    theme,
    preferredLanguage,
    memoryEnabled,
    webResearchDefault,
  ]);

  useEffect(() => {
    saveMemories(memories);
  }, [memories]);

  useEffect(() => {
    savePlannerTasks(plannerTasks);
  }, [plannerTasks]);

  // Reminder ticker (checks every 30 seconds)
  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const dueReminders = useMemo(() => {
    return plannerTasks.filter((t) => {
      if (t.completed || !t.dueAt) return false;
      const ts = new Date(t.dueAt).getTime();
      if (Number.isNaN(ts)) return false;
      return ts <= nowTick + 30 * 60 * 1000;
    });
  }, [plannerTasks, nowTick]);

  const visibleDueReminders = useMemo(
    () => dueReminders.filter((t) => !dismissedDueIds.includes(t.id)),
    [dueReminders, dismissedDueIds]
  );

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted") return;
    for (const task of dueReminders) {
      if (!notifiedTaskIdsRef.current.has(task.id)) {
        notifiedTaskIdsRef.current.add(task.id);
        try {
          new Notification(`${OFFICIAL_APP_NAME} Reminder`, {
            body: task.title,
          });
        } catch {
          // Ignore notification sandbox failures
        }
      }
    }
  }, [dueReminders]);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [input]);

  // Smooth scroll to latest messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeSession?.messages.length, isStreaming]);

  // Close attachment popover when clicking outside or pressing Escape
  useEffect(() => {
    if (!isAttachMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        attachMenuContainerRef.current &&
        !attachMenuContainerRef.current.contains(e.target as Node)
      ) {
        setIsAttachMenuOpen(false);
      }
    };
    const onKeyDownGlobal = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsAttachMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDownGlobal);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDownGlobal);
    };
  }, [isAttachMenuOpen]);

  const {
    activeReadId,
    readStatus,
    readError,
    playReadAloud,
    stopReadAloud,
  } = useReadAloud({ voiceId, playbackRate });

  const {
    voiceState,
    voiceError,
    clearVoiceError,
    interimHint,
    toggleListening,
    stopListening,
  } = useVoiceInput({
    onTranscript: (text) => setInput(text),
    getBaseText: () => inputRef.current,
    lang: activeSpeechLang,
  });

  const activeSessionIdRef = useRef<string | null>(activeSessionId);
  activeSessionIdRef.current = activeSessionId;
  const activeModeRef = useRef<StudyModeId>(activeMode);
  activeModeRef.current = activeMode;
  const isPrivateModeRef = useRef<boolean>(isPrivateMode);
  isPrivateModeRef.current = isPrivateMode;

  const handleLiveVoiceTurn = useCallback(
    (userText: string, assistantText: string) => {
      const cleanUser = userText.trim();
      const cleanAssistant = assistantText.trim();
      if (!cleanUser && !cleanAssistant) return;

      const now = Date.now();
      const modeSnapshot = activeModeRef.current;
      const newMessages: ChatMessage[] = [];
      if (cleanUser) {
        newMessages.push({
          id: createId(),
          role: "user",
          content: cleanUser,
          createdAt: now,
          mode: modeSnapshot,
        });
      }
      if (cleanAssistant) {
        newMessages.push({
          id: createId(),
          role: "assistant",
          content: cleanAssistant,
          createdAt: now + 1,
          mode: modeSnapshot,
        });
      }

      if (isPrivateModeRef.current) {
        setPrivateSession((prev) =>
          prev
            ? {
                ...prev,
                updatedAt: now,
                messages: [...prev.messages, ...newMessages],
              }
            : {
                id: PRIVATE_SESSION_ID,
                title: "Private Voice Chat",
                mode: modeSnapshot,
                messages: newMessages,
                updatedAt: now,
                isPrivate: true,
              }
        );
        return;
      }

      const currentSessionId = activeSessionIdRef.current;
      if (!currentSessionId) {
        const newId = createId();
        const titleBase = cleanUser || cleanAssistant || "Live Voice Chat";
        const trimmedTitle =
          titleBase.length > 42
            ? `${titleBase.slice(0, 42).trim()}...`
            : titleBase;
        const created: ChatSession = {
          id: newId,
          title: `Voice: ${trimmedTitle}`,
          mode: modeSnapshot,
          messages: newMessages,
          updatedAt: now,
        };
        activeSessionIdRef.current = newId;
        setActiveSessionId(newId);
        setSessions((prev) => [created, ...prev]);
      } else {
        setSessions((prev) => {
          const exists = prev.some((s) => s.id === currentSessionId);
          if (!exists) {
            const titleBase = cleanUser || cleanAssistant || "Live Voice Chat";
            const trimmedTitle =
              titleBase.length > 42
                ? `${titleBase.slice(0, 42).trim()}...`
                : titleBase;
            return [
              {
                id: currentSessionId,
                title: `Voice: ${trimmedTitle}`,
                mode: modeSnapshot,
                messages: newMessages,
                updatedAt: now,
              },
              ...prev,
            ];
          }
          return prev.map((s) =>
            s.id === currentSessionId
              ? {
                  ...s,
                  updatedAt: now,
                  messages: [...s.messages, ...newMessages],
                }
              : s
          );
        });
      }
    },
    []
  );

  const liveVoice = useLiveVoiceConversation({
    voiceId,
    mode: activeMode,
    preferredLanguage,
    speechLang: activeSpeechLang,
    onTurnFinalized: handleLiveVoiceTurn,
  });

  const handleOpenLiveVoice = useCallback(() => {
    stopReadAloud();
    if (voiceState === "listening" || voiceState === "recording") {
      stopListening();
    }
    clearVoiceError();
    setUiNotice(null);
    liveVoice.openLiveVoice();
  }, [clearVoiceError, liveVoice, stopListening, stopReadAloud, voiceState]);

  const handleNewChat = useCallback(() => {
    if (streamAbortRef.current) {
      streamAbortRef.current.abort();
      streamAbortRef.current = null;
      setIsStreaming(false);
    }
    stopReadAloud();
    setIsPrivateMode(false);
    setPrivateSession(null);
    setActiveWorkspace("chat");
    setActiveSessionId(null);
    setAttachment(null);
    setEditingMessageId(null);
    setEditingDraft("");
    setIsClearConfirmOpen(false);
    setIsAttachMenuOpen(false);
    setInput("");
    setUiNotice(null);
  }, [stopReadAloud]);

  const handleNewPrivateChat = useCallback(() => {
    if (streamAbortRef.current) {
      streamAbortRef.current.abort();
      streamAbortRef.current = null;
      setIsStreaming(false);
    }
    stopReadAloud();
    setIsPrivateMode(true);
    setPrivateSession({
      id: PRIVATE_SESSION_ID,
      title: "Private Chat",
      mode: activeModeRef.current,
      messages: [],
      updatedAt: Date.now(),
      isPrivate: true,
    });
    setActiveWorkspace("chat");
    setActiveSessionId(null);
    setAttachment(null);
    setEditingMessageId(null);
    setEditingDraft("");
    setIsClearConfirmOpen(false);
    setIsAttachMenuOpen(false);
    setInput("");
    setUiNotice(null);
  }, [stopReadAloud]);

  const handleSelectSession = useCallback(
    (id: string) => {
      if (streamAbortRef.current) {
        streamAbortRef.current.abort();
        streamAbortRef.current = null;
        setIsStreaming(false);
      }
      stopReadAloud();
      const target = sessions.find((s) => s.id === id);
      if (target) {
        setIsPrivateMode(false);
        setPrivateSession(null);
        setActiveWorkspace("chat");
        setActiveSessionId(target.id);
        setActiveMode(target.mode);
        setEditingMessageId(null);
        setEditingDraft("");
        setIsClearConfirmOpen(false);
      }
    },
    [sessions, stopReadAloud]
  );

  const handleRenameSession = useCallback((id: string, nextTitle: string) => {
    const clean = nextTitle.trim();
    if (!clean) return;
    setSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, title: clean } : s))
    );
  }, []);

  const handleDeleteSession = useCallback(
    (id: string) => {
      setSessions((prev) => {
        const next = prev.filter((s) => s.id !== id);
        if (activeSessionId === id && !isPrivateMode) {
          setActiveSessionId(next.length > 0 ? next[0].id : null);
          setEditingMessageId(null);
          setIsClearConfirmOpen(false);
        }
        return next;
      });
    },
    [activeSessionId, isPrivateMode]
  );

  const handleClearCurrentChat = useCallback(() => {
    if (streamAbortRef.current) {
      streamAbortRef.current.abort();
      streamAbortRef.current = null;
      setIsStreaming(false);
    }
    stopReadAloud();

    if (isPrivateMode) {
      setPrivateSession({
        id: PRIVATE_SESSION_ID,
        title: "Private Chat",
        mode: activeMode,
        messages: [],
        updatedAt: Date.now(),
        isPrivate: true,
      });
    } else if (activeSessionId) {
      setSessions((prev) => prev.filter((s) => s.id !== activeSessionId));
      setActiveSessionId(null);
    }

    setAttachment(null);
    setEditingMessageId(null);
    setEditingDraft("");
    setIsClearConfirmOpen(false);
    setUiNotice(null);
  }, [activeMode, activeSessionId, isPrivateMode, stopReadAloud]);

  const handleClearAllChats = useCallback(() => {
    if (streamAbortRef.current) {
      streamAbortRef.current.abort();
      streamAbortRef.current = null;
      setIsStreaming(false);
    }
    stopReadAloud();
    setSessions([]);
    setActiveSessionId(null);
    setPrivateSession(null);
    setIsPrivateMode(false);
    setEditingMessageId(null);
    setIsClearConfirmOpen(false);
    setIsSettingsOpen(false);
  }, [stopReadAloud]);

  const handleExportLocalData = useCallback(() => {
    const json = exportAllLocalData();
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `mlindos-intelligence-backup-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, []);

  const handleWipeAllData = useCallback(() => {
    if (streamAbortRef.current) {
      streamAbortRef.current.abort();
      streamAbortRef.current = null;
      setIsStreaming(false);
    }
    stopReadAloud();
    wipeAllLocalData();
    setSessions([]);
    setMemories([]);
    setPlannerTasks([]);
    setMemoryEnabled(false);
    setActiveSessionId(null);
    setPrivateSession(null);
    setIsPrivateMode(false);
    setEditingMessageId(null);
    setIsClearConfirmOpen(false);
    setIsSettingsOpen(false);
    setUiNotice("All local chats, personal memories, and planner tasks were erased.");
  }, [stopReadAloud]);

  const handleSelectMode = useCallback(
    (mode: StudyModeId) => {
      setActiveMode(mode);
      if (isPrivateMode) {
        setPrivateSession((prev) => (prev ? { ...prev, mode } : prev));
      } else if (activeSession && activeSession.messages.length === 0) {
        setSessions((prev) =>
          prev.map((s) => (s.id === activeSession.id ? { ...s, mode } : s))
        );
      }
    },
    [activeSession, isPrivateMode]
  );

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    setIsAttachMenuOpen(false);
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setUiNotice("Please select an image file (JPG, PNG, or WebP photo).");
      return;
    }

    try {
      setUiNotice(null);
      const compressed = await compressImageFile(file);
      setAttachment(compressed);
    } catch (err) {
      setUiNotice(
        err instanceof Error ? err.message : "Could not attach image."
      );
    }
  };

  const handlePdfFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    setIsAttachMenuOpen(false);
    if (!file) return;

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setUiNotice("Please select a valid PDF (.pdf) document.");
      return;
    }

    try {
      setUiNotice(null);
      const pdf = await readPdfFile(file);
      setAttachment(pdf);
    } catch (err) {
      setUiNotice(
        err instanceof Error ? err.message : "Could not attach PDF document."
      );
    }
  };

  const handleTextFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    setIsAttachMenuOpen(false);
    if (!file) return;

    if (!isSupportedTextOrCodeFile(file)) {
      setUiNotice(
        "Supported data/code files: CSV, TSV, JSON, TXT, Markdown, Python, JS/TS, HTML, CSS, SQL, YAML, XML, or LOG."
      );
      return;
    }

    try {
      setUiNotice(null);
      const dataFile = await readTextOrDataFile(file);
      setAttachment(dataFile);
    } catch (err) {
      setUiNotice(
        err instanceof Error ? err.message : "Could not attach file."
      );
    }
  };

  const handleStopStreaming = useCallback(() => {
    if (streamAbortRef.current) {
      streamAbortRef.current.abort();
      streamAbortRef.current = null;
    }
    setIsStreaming(false);
  }, []);

  const streamConversationReply = useCallback(
    async (
      targetSessionId: string,
      assistantMessageId: string,
      conversationForApi: ChatMessage[],
      effectiveMode: StudyModeId,
      options: {
        isPrivateSession: boolean;
        useWebResearch: boolean;
      }
    ) => {
      setIsStreaming(true);
      const controller = new AbortController();
      streamAbortRef.current = controller;

      let accumulated = "";
      let attachedSources: SourceReference[] = [];

      const updateAssistantMessage = (
        content: string,
        isError = false,
        sources?: SourceReference[]
      ) => {
        const applyPatch = (m: ChatMessage): ChatMessage =>
          m.id === assistantMessageId
            ? {
                ...m,
                content,
                isError,
                ...(sources && sources.length > 0
                  ? { sources, usedWebResearch: true }
                  : {}),
              }
            : m;

        if (targetSessionId === PRIVATE_SESSION_ID) {
          setPrivateSession((prev) =>
            prev
              ? {
                  ...prev,
                  updatedAt: Date.now(),
                  messages: prev.messages.map(applyPatch),
                }
              : prev
          );
        } else {
          setSessions((prev) =>
            prev.map((s) =>
              s.id === targetSessionId
                ? {
                    ...s,
                    updatedAt: Date.now(),
                    messages: s.messages.map(applyPatch),
                  }
                : s
            )
          );
        }
      };

      const memoryContext =
        !options.isPrivateSession && memoryEnabled
          ? memories.map((m) => `[${m.category}] ${m.text}`)
          : [];

      const plannerContext = !options.isPrivateSession
        ? plannerTasks
            .filter((t) => !t.completed)
            .slice(0, 10)
            .map(
              (t) =>
                `${t.title}${t.dueAt ? ` (due ${t.dueAt})` : ""} [${t.priority}]`
            )
        : [];

      try {
        const response = await fetch("/api/chat/stream", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            mode: effectiveMode,
            webResearch: options.useWebResearch || effectiveMode === "research",
            preferredLanguage,
            isPrivate: options.isPrivateSession,
            memoryContext,
            plannerContext,
            messages: conversationForApi.map((m) => ({
              role: m.role,
              content: m.content,
              image: m.image
                ? {
                    mimeType: m.image.mimeType,
                    data: m.image.data,
                    name: m.image.name,
                  }
                : undefined,
              document: m.document
                ? {
                    mimeType: m.document.mimeType,
                    data: m.document.data,
                    name: m.document.name,
                    sizeBytes: m.document.sizeBytes,
                  }
                : undefined,
              textAttachment: m.textAttachment
                ? {
                    mimeType: m.textAttachment.mimeType,
                    textContent: m.textAttachment.textContent,
                    name: m.textAttachment.name,
                    sizeBytes: m.textAttachment.sizeBytes,
                    previewSummary: m.textAttachment.previewSummary,
                  }
                : undefined,
            })),
          }),
        });

        if (!response.ok || !response.body) {
          if (response.status === 413) {
            throw new Error(
              "The attached file is too large to send. Please use a smaller image, PDF (max 10 MB), or data file (max 512 KB)."
            );
          }
          const errJson = (await response.json().catch(() => null)) as {
            error?: string;
          } | null;
          throw new Error(
            errJson?.error ||
              "MLINDOS INTELLIGENCE AI is temporarily unreachable. Please try again in a moment."
          );
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n\n");
          buffer = lines.pop() ?? "";

          for (const block of lines) {
            const trimmedBlock = block.trim();
            if (!trimmedBlock.startsWith("data:")) continue;
            const jsonText = trimmedBlock.slice(5).trim();
            if (!jsonText) continue;

            try {
              const event = JSON.parse(jsonText) as {
                type?: string;
                text?: string;
                message?: string;
                sources?: SourceReference[];
              };
              if (event.type === "delta" && event.text) {
                accumulated += event.text;
                updateAssistantMessage(accumulated, false, attachedSources);
              } else if (
                event.type === "sources" &&
                Array.isArray(event.sources)
              ) {
                attachedSources = event.sources.filter((s) =>
                  isSafeHttpUrl(s.url)
                );
                updateAssistantMessage(accumulated, false, attachedSources);
              } else if (event.type === "error") {
                throw new Error(
                  event.message || "An error occurred while generating a reply."
                );
              }
            } catch (parseErr) {
              if (
                parseErr instanceof Error &&
                !parseErr.message.includes("JSON")
              ) {
                throw parseErr;
              }
            }
          }
        }

        if (!accumulated.trim()) {
          updateAssistantMessage(
            "I could not generate a response for that request. Please try phrasing it slightly differently or tapping Try Again.",
            true
          );
        } else if (autoRead) {
          void playReadAloud(assistantMessageId, accumulated);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          if (!accumulated.trim()) {
            updateAssistantMessage("Generation stopped.", false);
          }
        } else {
          const rawMsg =
            err instanceof Error
              ? err.message
              : "Network error while contacting Gemini AI.";
          const friendly =
            rawMsg.toLowerCase().includes("failed to fetch") ||
            rawMsg.toLowerCase().includes("networkerror")
              ? "Unable to reach the AI service right now. Please check your internet connection and tap Try Again."
              : rawMsg;
          updateAssistantMessage(friendly, true);
        }
      } finally {
        streamAbortRef.current = null;
        setIsStreaming(false);
      }
    },
    [
      autoRead,
      memories,
      memoryEnabled,
      plannerTasks,
      playReadAloud,
      preferredLanguage,
    ]
  );

  const sendMessage = useCallback(
    async (overridePrompt?: string, overrideMode?: StudyModeId) => {
      const trimmed = (overridePrompt ?? input).trim();
      if ((!trimmed && !attachment) || isStreaming) {
        return;
      }

      const effectiveMode = overrideMode ?? activeMode;
      if (overrideMode) {
        setActiveMode(overrideMode);
      }

      if (voiceState === "listening" || voiceState === "recording") {
        stopListening();
      }
      clearVoiceError();
      setUiNotice(null);
      setIsAttachMenuOpen(false);
      setEditingMessageId(null);
      stopReadAloud();

      const now = Date.now();
      const defaultAttachPrompt =
        attachment?.kind === "pdf"
          ? "Please read this attached PDF document, summarize its key points, and explain anything important."
          : attachment?.kind === "text"
            ? `Please inspect this attached file (${attachment.name}), analyze its contents or data, and explain key insights or fixes.`
            : "Please examine this attached image and help me.";

      const userMessage: ChatMessage = {
        id: createId(),
        role: "user",
        content: trimmed || defaultAttachPrompt,
        createdAt: now,
        mode: effectiveMode,
        image:
          attachment?.kind === "image"
            ? {
                mimeType: attachment.mimeType,
                data: attachment.data,
                name: attachment.name,
              }
            : undefined,
        document:
          attachment?.kind === "pdf"
            ? {
                mimeType: attachment.mimeType,
                data: attachment.data,
                name: attachment.name,
                sizeBytes: attachment.sizeBytes,
              }
            : undefined,
        textAttachment:
          attachment?.kind === "text"
            ? {
                mimeType: attachment.mimeType,
                textContent: attachment.textContent,
                name: attachment.name,
                sizeBytes: attachment.sizeBytes,
                previewSummary: attachment.previewSummary,
              }
            : undefined,
      };

      const assistantMessageId = createId();
      const placeholderAssistant: ChatMessage = {
        id: assistantMessageId,
        role: "assistant",
        content: "",
        createdAt: now + 1,
        mode: effectiveMode,
      };

      let targetSessionId = PRIVATE_SESSION_ID;
      let conversationForApi: ChatMessage[] = [];

      if (isPrivateMode) {
        conversationForApi = [...(privateSession?.messages ?? []), userMessage];
        setPrivateSession((prev) =>
          prev
            ? {
                ...prev,
                mode: effectiveMode,
                updatedAt: now,
                messages: [...prev.messages, userMessage, placeholderAssistant],
              }
            : {
                id: PRIVATE_SESSION_ID,
                title: "Private Chat",
                mode: effectiveMode,
                messages: [userMessage, placeholderAssistant],
                updatedAt: now,
                isPrivate: true,
              }
        );
      } else if (!activeSessionId) {
        const newId = createId();
        const titleSource =
          trimmed ||
          (attachment?.kind === "pdf"
            ? `PDF: ${attachment.name}`
            : attachment?.kind === "text"
              ? `File: ${attachment.name}`
              : "Image question");
        const title =
          titleSource.length > 46
            ? `${titleSource.slice(0, 46).trim()}...`
            : titleSource;

        const newSession: ChatSession = {
          id: newId,
          title,
          mode: effectiveMode,
          messages: [userMessage, placeholderAssistant],
          updatedAt: now,
        };
        targetSessionId = newId;
        conversationForApi = [userMessage];
        setSessions((prev) => [newSession, ...prev]);
        setActiveSessionId(newId);
      } else {
        targetSessionId = activeSessionId;
        const existing = sessions.find((s) => s.id === targetSessionId);
        conversationForApi = [...(existing?.messages ?? []), userMessage];
        setSessions((prev) =>
          prev.map((s) =>
            s.id === targetSessionId
              ? {
                  ...s,
                  mode: effectiveMode,
                  updatedAt: now,
                  messages: [...s.messages, userMessage, placeholderAssistant],
                }
              : s
          )
        );
      }

      setInput("");
      setAttachment(null);

      await streamConversationReply(
        targetSessionId,
        assistantMessageId,
        conversationForApi,
        effectiveMode,
        {
          isPrivateSession: isPrivateMode,
          useWebResearch: webResearchThisTurn,
        }
      );
    },
    [
      activeMode,
      activeSessionId,
      attachment,
      clearVoiceError,
      input,
      isPrivateMode,
      isStreaming,
      privateSession?.messages,
      sessions,
      stopListening,
      stopReadAloud,
      streamConversationReply,
      voiceState,
      webResearchThisTurn,
    ]
  );

  const handleRegenerateResponse = useCallback(
    async (assistantMsgId: string) => {
      if (isStreaming || !activeSession) return;
      const targetIdx = activeSession.messages.findIndex(
        (m) => m.id === assistantMsgId
      );
      if (targetIdx <= 0) return;

      stopReadAloud();
      setUiNotice(null);
      setEditingMessageId(null);

      const historyBeforeAssistant = activeSession.messages.slice(0, targetIdx);
      const effectiveMode = activeSession.messages[targetIdx].mode || activeMode;
      const newAssistantId = createId();
      const placeholderAssistant: ChatMessage = {
        id: newAssistantId,
        role: "assistant",
        content: "",
        createdAt: Date.now(),
        mode: effectiveMode,
      };

      if (isPrivateMode) {
        setPrivateSession((prev) =>
          prev
            ? {
                ...prev,
                updatedAt: Date.now(),
                messages: [...historyBeforeAssistant, placeholderAssistant],
              }
            : prev
        );
      } else {
        setSessions((prev) =>
          prev.map((s) =>
            s.id === activeSession.id
              ? {
                  ...s,
                  updatedAt: Date.now(),
                  messages: [...historyBeforeAssistant, placeholderAssistant],
                }
              : s
          )
        );
      }

      await streamConversationReply(
        isPrivateMode ? PRIVATE_SESSION_ID : activeSession.id,
        newAssistantId,
        historyBeforeAssistant,
        effectiveMode,
        {
          isPrivateSession: isPrivateMode,
          useWebResearch: webResearchThisTurn,
        }
      );
    },
    [
      activeMode,
      activeSession,
      isPrivateMode,
      isStreaming,
      stopReadAloud,
      streamConversationReply,
      webResearchThisTurn,
    ]
  );

  const handleStartEditMessage = useCallback(
    (msg: ChatMessage) => {
      if (isStreaming) return;
      setEditingMessageId(msg.id);
      setEditingDraft(msg.content);
    },
    [isStreaming]
  );

  const handleCancelEditMessage = useCallback(() => {
    setEditingMessageId(null);
    setEditingDraft("");
  }, []);

  const handleSaveAndResendMessage = useCallback(
    async (userMsgId: string) => {
      if (isStreaming || !activeSession) return;
      const editedText = editingDraft.trim();
      const targetIdx = activeSession.messages.findIndex(
        (m) => m.id === userMsgId
      );
      if (targetIdx === -1) return;

      const targetMsg = activeSession.messages[targetIdx];
      if (
        !editedText &&
        !targetMsg.image &&
        !targetMsg.document &&
        !targetMsg.textAttachment
      ) {
        return;
      }

      stopReadAloud();
      setUiNotice(null);
      setEditingMessageId(null);
      setEditingDraft("");

      const updatedUserMsg: ChatMessage = {
        ...targetMsg,
        content: editedText || targetMsg.content,
        createdAt: Date.now(),
      };

      const historyThroughEdited = [
        ...activeSession.messages.slice(0, targetIdx),
        updatedUserMsg,
      ];

      const effectiveMode = updatedUserMsg.mode || activeMode;
      const newAssistantId = createId();
      const placeholderAssistant: ChatMessage = {
        id: newAssistantId,
        role: "assistant",
        content: "",
        createdAt: Date.now() + 1,
        mode: effectiveMode,
      };

      if (isPrivateMode) {
        setPrivateSession((prev) =>
          prev
            ? {
                ...prev,
                updatedAt: Date.now(),
                messages: [...historyThroughEdited, placeholderAssistant],
              }
            : prev
        );
      } else {
        setSessions((prev) =>
          prev.map((s) =>
            s.id === activeSession.id
              ? {
                  ...s,
                  updatedAt: Date.now(),
                  messages: [...historyThroughEdited, placeholderAssistant],
                }
              : s
          )
        );
      }

      await streamConversationReply(
        isPrivateMode ? PRIVATE_SESSION_ID : activeSession.id,
        newAssistantId,
        historyThroughEdited,
        effectiveMode,
        {
          isPrivateSession: isPrivateMode,
          useWebResearch: webResearchThisTurn,
        }
      );
    },
    [
      activeMode,
      activeSession,
      editingDraft,
      isPrivateMode,
      isStreaming,
      stopReadAloud,
      streamConversationReply,
      webResearchThisTurn,
    ]
  );

  // Planner & Memory CRUD callbacks
  const handleAddPlannerTask = useCallback(
    (task: Omit<PlannerTask, "id" | "createdAt" | "completed">) => {
      setPlannerTasks((prev) => [
        {
          id: createId(),
          createdAt: Date.now(),
          completed: false,
          ...task,
        },
        ...prev,
      ]);
    },
    []
  );

  const handleAddMultiplePlannerTasks = useCallback(
    (items: Omit<PlannerTask, "id" | "createdAt" | "completed">[]) => {
      const now = Date.now();
      const created: PlannerTask[] = items.map((item, index) => ({
        id: `${createId()}-${index}`,
        createdAt: now + index,
        completed: false,
        ...item,
      }));
      setPlannerTasks((prev) => [...created, ...prev]);
    },
    []
  );

  const handleTogglePlannerTask = useCallback((id: string) => {
    setPlannerTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  }, []);

  const handleDeletePlannerTask = useCallback((id: string) => {
    setPlannerTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleAddMemory = useCallback(
    (text: string, category: MemoryItem["category"]) => {
      setMemories((prev) => [
        {
          id: createId(),
          text,
          category,
          createdAt: Date.now(),
        },
        ...prev,
      ]);
    },
    []
  );

  const handleDeleteMemory = useCallback((id: string) => {
    setMemories((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const handleClearMemories = useCallback(() => {
    setMemories([]);
  }, []);

  const handleAskAiAboutPlan = useCallback(
    (prompt: string) => {
      setIsPrivateMode(false);
      setActiveWorkspace("chat");
      void sendMessage(prompt, "problem_solver");
    },
    [sendMessage]
  );

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      const isCoarsePointer =
        typeof window !== "undefined" &&
        window.matchMedia?.("(pointer: coarse)")?.matches;
      if (!isCoarsePointer) {
        e.preventDefault();
        void sendMessage();
      }
    }
  };

  const handleCopyMessage = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMessageId(id);
      setTimeout(() => setCopiedMessageId(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const messages = activeSession?.messages ?? [];

  const workspaceLabel: Record<AppWorkspaceView, string> = {
    chat: OFFICIAL_APP_NAME,
    planner: "Planner & Memory",
    image: "Image Creator",
    homework: "Homework Photo Solver",
    cv: "Professional CV Creator",
    jobs: "Job Assistant",
    design: "Design Studio",
  };

  const isResearchActive = activeMode === "research" || webResearchThisTurn;

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-white text-neutral-950 dark:bg-[#0B0D11] dark:text-neutral-100">
      <SidebarDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        desktopVisible={desktopSidebarVisible}
        activeWorkspace={activeWorkspace}
        onSelectWorkspace={setActiveWorkspace}
        sessions={sessions}
        activeSessionId={isPrivateMode ? null : activeSessionId}
        isPrivateActive={isPrivateMode}
        onSelectSession={handleSelectSession}
        onRenameSession={handleRenameSession}
        onDeleteSession={handleDeleteSession}
        onNewChat={handleNewChat}
        onNewPrivateChat={handleNewPrivateChat}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenAbout={() => setIsAboutModalOpen(true)}
      />

      {/* Main Content Stage */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Minimal Single-Row Top Bar */}
        <header className="pt-safe flex h-14 shrink-0 items-center justify-between gap-2 border-b border-neutral-200/70 bg-white/95 px-3 backdrop-blur-md dark:border-neutral-800/80 dark:bg-[#0B0D11]/95 sm:px-5">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              aria-label="Open side menu"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setDesktopSidebarVisible((v) => !v)}
              aria-label={
                desktopSidebarVisible ? "Hide side menu" : "Show side menu"
              }
              className="hidden min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:flex"
            >
              <PanelLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setActiveWorkspace("chat")}
              className="flex min-w-0 items-center gap-2.5 rounded-xl px-1.5 py-1 text-left transition-colors hover:bg-slate-100/70 dark:hover:bg-slate-800/50"
            >
              <BrandMark size="sm" />
              <span className="truncate font-display text-sm font-semibold tracking-tight text-slate-950 dark:text-white sm:text-[15px]">
                {workspaceLabel[activeWorkspace]}
              </span>
            </button>

            {activeWorkspace === "chat" && isPrivateMode && (
              <span
                title="Temporary private session — excluded from history and personal memory"
                className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-sky-300 whitespace-nowrap"
              >
                <Shield className="h-3 w-3" />
                <span className="hidden sm:inline">Private Chat</span>
                <span className="sm:hidden">Private</span>
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            {activeWorkspace !== "chat" && (
              <button
                type="button"
                onClick={() => setActiveWorkspace("chat")}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Chat</span>
              </button>
            )}

            {activeWorkspace === "chat" && messages.length > 0 && (
              <button
                type="button"
                onClick={() => setIsClearConfirmOpen(true)}
                aria-label="Clear current chat"
                title="Clear current chat"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-300 dark:hover:bg-red-950/40 dark:hover:text-red-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                setTheme((prev) => (prev === "dark" ? "light" : "dark"))
              }
              aria-label={
                theme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === "dark" ? (
                <Sun className="h-4.5 w-4.5" />
              ) : (
                <Moon className="h-4.5 w-4.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleNewChat}
              aria-label="New chat"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
            >
              <SquarePen className="h-4.5 w-4.5" />
            </button>

            <button
              type="button"
              onClick={() => setIsAboutModalOpen(true)}
              aria-label="About Mlindos MR AI founder profile"
              title="About Mlindos MR AI"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full transition-opacity hover:opacity-90"
            >
              <CreatorAvatar size="xs" />
            </button>
          </div>
        </header>

        {/* Due Reminder Alert Banner */}
        {visibleDueReminders.length > 0 && activeWorkspace !== "planner" && (
          <div className="border-b border-blue-200 bg-blue-50/90 px-4 py-2 dark:border-blue-900/60 dark:bg-blue-950/40 sm:px-6">
            <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2 text-xs text-blue-950 dark:text-sky-100">
                <Bell className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-sky-400" />
                <span className="truncate font-medium">
                  Reminder due: {visibleDueReminders[0].title}
                  {visibleDueReminders.length > 1
                    ? ` (+${visibleDueReminders.length - 1} more)`
                    : ""}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveWorkspace("planner")}
                  className="min-h-[30px] rounded-lg bg-blue-600 px-2.5 text-[11px] font-semibold text-white hover:bg-blue-700"
                >
                  Open Planner
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDismissedDueIds((prev) => [
                      ...prev,
                      ...visibleDueReminders.map((t) => t.id),
                    ])
                  }
                  aria-label="Dismiss reminder notice"
                  className="flex min-h-[30px] min-w-[30px] items-center justify-center rounded-lg text-blue-800 hover:bg-blue-200/60 dark:text-sky-200 dark:hover:bg-blue-900/50"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Clear Current Chat Confirmation Banner */}
        {isClearConfirmOpen && activeWorkspace === "chat" && messages.length > 0 && (
          <div className="border-b border-red-200 bg-red-50/95 px-4 py-2.5 dark:border-red-900/60 dark:bg-red-950/40 sm:px-6">
            <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-medium text-red-900 dark:text-red-200">
                Clear this conversation? All messages in this chat will be removed.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearCurrentChat}
                  className="min-h-[36px] rounded-xl bg-red-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-red-700"
                >
                  Clear Chat
                </button>
                <button
                  type="button"
                  onClick={() => setIsClearConfirmOpen(false)}
                  className="min-h-[36px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Scrollable Workspace Body */}
        <main className="scrollbar-subtle flex-1 overflow-y-auto scroll-smooth">
          {activeWorkspace === "planner" ? (
            <PlannerMemoryStudio
              tasks={plannerTasks}
              onAddTask={handleAddPlannerTask}
              onAddMultipleTasks={handleAddMultiplePlannerTasks}
              onToggleTask={handleTogglePlannerTask}
              onDeleteTask={handleDeletePlannerTask}
              memories={memories}
              memoryEnabled={memoryEnabled}
              onToggleMemoryEnabled={() => setMemoryEnabled((v) => !v)}
              onAddMemory={handleAddMemory}
              onDeleteMemory={handleDeleteMemory}
              onClearMemories={handleClearMemories}
              onAskAiAboutPlan={handleAskAiAboutPlan}
            />
          ) : activeWorkspace === "image" ? (
            <ImageCreator />
          ) : activeWorkspace === "homework" ? (
            <PhotoHomeworkSolver
              selectedVoiceName={activeVoiceObj.name}
              activeReadId={activeReadId}
              readStatus={readStatus}
              onPlayReadAloud={playReadAloud}
            />
          ) : activeWorkspace === "cv" ? (
            <CvCreator />
          ) : activeWorkspace === "jobs" ? (
            <JobApplicationAssistant
              selectedVoiceName={activeVoiceObj.name}
              activeReadId={activeReadId}
              readStatus={readStatus}
              onPlayReadAloud={playReadAloud}
            />
          ) : activeWorkspace === "design" ? (
            <CreativeDesignStudio />
          ) : messages.length === 0 ? (
            /* Clean ChatGPT-Inspired Welcome Canvas */
            <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col items-center justify-center px-4 py-8 sm:px-6">
              <div className="flex items-center gap-3">
                <BrandMark size="md" className="shadow-sm" />
                <button
                  type="button"
                  onClick={() => setIsAboutModalOpen(true)}
                  aria-label="View founder profile"
                  className="rounded-full transition-transform hover:scale-105"
                >
                  <CreatorAvatar size="sm" />
                </button>
              </div>

              {isPrivateMode && (
                <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50/90 px-3 py-1 text-xs font-medium text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-sky-200">
                  <Shield className="h-3.5 w-3.5" />
                  <span>
                    Private Chat Active · Not saved to history or memory
                  </span>
                </div>
              )}

              <h2 className="mt-4 text-center font-display text-2xl font-semibold tracking-tight text-neutral-950 dark:text-white sm:text-4xl text-balance">
                {isPrivateMode
                  ? "Private conversation ready"
                  : "Hello! How can I help you today?"}
              </h2>

              <p className="mt-2 max-w-lg text-center text-sm text-neutral-500 dark:text-neutral-400">
                Real-life problem solving, South African & global legal info,
                web research with sources, coding, CSV/PDF analysis, and
                multilingual African & global voice chat.
              </p>

              <button
                type="button"
                onClick={() => setIsAboutModalOpen(true)}
                className="mt-3 text-xs font-medium text-blue-600 transition-colors hover:underline dark:text-blue-400"
              >
                {CREATOR_CREDIT} · About Mlindos MR AI
              </button>

              {/* Prominent One-Tap Live Voice CTA */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleOpenLiveVoice}
                  className="inline-flex min-h-[46px] items-center gap-2.5 rounded-full bg-neutral-950 px-5 py-2.5 text-sm font-semibold text-white ring-1 ring-blue-500/40 shadow-sm transition-transform hover:scale-[1.02] hover:bg-neutral-900 active:scale-[0.98] dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-100"
                >
                  <AudioLines className="h-4.5 w-4.5 text-blue-500 dark:text-blue-600" />
                  <span>Start Live Voice Chat</span>
                </button>
                {!isPrivateMode && (
                  <button
                    type="button"
                    onClick={handleNewPrivateChat}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 dark:border-neutral-800 dark:bg-[#14171F] dark:text-neutral-200 dark:hover:bg-[#191D27]"
                  >
                    <Shield className="h-4 w-4 text-blue-600 dark:text-sky-400" />
                    <span>Private Chat</span>
                  </button>
                )}
              </div>

              {/* 4 Clean Prompt Suggestions */}
              <div className="mt-7 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
                {WELCOME_CARDS.map((card) => (
                  <button
                    key={card.title}
                    type="button"
                    onClick={() => void sendMessage(card.prompt, card.mode)}
                    className="rounded-2xl border border-neutral-200/90 bg-white px-4 py-3.5 text-left transition-colors hover:border-blue-500/40 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-[#14171F] dark:hover:border-blue-500/40 dark:hover:bg-[#191D27]"
                  >
                    <p className="text-xs font-semibold text-neutral-950 dark:text-white">
                      {card.title}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                      {card.prompt}
                    </p>
                  </button>
                ))}
              </div>

              {/* Compact Studio Shortcuts */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                {(
                  [
                    {
                      id: "planner",
                      label: "Planner & Memory",
                      icon: CalendarCheck2,
                    },
                    { id: "homework", label: "Photo Homework", icon: Camera },
                    { id: "cv", label: "CV Creator", icon: FileBadge2 },
                    { id: "jobs", label: "Job Assistant", icon: Briefcase },
                    { id: "image", label: "Image Creator", icon: ImagePlus },
                    { id: "design", label: "Design Studio", icon: Palette },
                  ] as const
                ).map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => setActiveWorkspace(tool.id)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-neutral-200/90 bg-neutral-50/80 px-3 text-xs font-medium text-neutral-700 transition-colors hover:border-blue-500/40 hover:bg-blue-50/60 hover:text-blue-700 dark:border-neutral-800 dark:bg-[#14171F] dark:text-neutral-300 dark:hover:border-blue-500/40 dark:hover:text-blue-400 whitespace-nowrap shrink-0"
                    >
                      <Icon className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                      <span>{tool.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Clean Conversation Thread */
            <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
              {messages.map((msg, idx) => {
                const isLastMessage = idx === messages.length - 1;
                const modeMeta =
                  STUDY_MODES.find((m) => m.id === msg.mode)?.shortLabel ??
                  "General";

                if (msg.role === "user") {
                  const isEditingThis = editingMessageId === msg.id;

                  return (
                    <div key={msg.id} className="group flex flex-col items-end">
                      <div className="max-w-[88%] rounded-3xl bg-neutral-100 px-4 py-3 text-neutral-950 dark:bg-[#1C2029] dark:text-neutral-100 sm:max-w-[75%]">
                        {msg.image && msg.image.data ? (
                          <div className="mb-2.5 overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-700">
                            <img
                              src={`data:${msg.image.mimeType};base64,${msg.image.data}`}
                              alt={msg.image.name || "Attached image"}
                              referrerPolicy="no-referrer"
                              className="max-h-60 w-full bg-neutral-100 object-contain dark:bg-neutral-900"
                            />
                          </div>
                        ) : msg.image?.name ? (
                          <div className="mb-2 inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-2.5 py-1.5 text-xs text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                            <ImagePlus className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                            <span className="max-w-[200px] truncate">
                              {msg.image.name}
                            </span>
                          </div>
                        ) : null}

                        {msg.document && (
                          <div className="mb-2.5 flex items-center gap-2.5 rounded-2xl border border-neutral-200 bg-white px-3 py-2 text-left dark:border-neutral-700 dark:bg-neutral-800/80">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                              <FileText className="h-4.5 w-4.5" />
                            </div>
                            <div className="min-w-0">
                              <p className="max-w-[210px] truncate text-xs font-semibold text-neutral-900 dark:text-white">
                                {msg.document.name}
                              </p>
                              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                                PDF Document
                                {msg.document.sizeBytes
                                  ? ` · ${formatFileSize(msg.document.sizeBytes)}`
                                  : ""}
                              </p>
                            </div>
                          </div>
                        )}

                        {msg.textAttachment && (
                          <div className="mb-2.5 flex items-center gap-2.5 rounded-2xl border border-neutral-200 bg-white px-3 py-2 text-left dark:border-neutral-700 dark:bg-neutral-800/80">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                              <FileCode2 className="h-4.5 w-4.5" />
                            </div>
                            <div className="min-w-0">
                              <p className="max-w-[210px] truncate text-xs font-semibold text-neutral-900 dark:text-white">
                                {msg.textAttachment.name}
                              </p>
                              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                                {msg.textAttachment.previewSummary || "Data / Code"}
                                {msg.textAttachment.sizeBytes
                                  ? ` · ${formatFileSize(msg.textAttachment.sizeBytes)}`
                                  : ""}
                              </p>
                            </div>
                          </div>
                        )}

                        {isEditingThis ? (
                          <div className="min-w-[220px] space-y-2.5 sm:min-w-[320px]">
                            <textarea
                              rows={3}
                              value={editingDraft}
                              onChange={(e) => setEditingDraft(e.target.value)}
                              aria-label="Edit message"
                              className="w-full resize-y rounded-xl border border-blue-500/60 bg-white px-3 py-2 text-sm leading-relaxed text-neutral-950 focus:outline-none dark:bg-neutral-900 dark:text-white"
                              autoFocus
                            />
                            <div className="flex flex-wrap justify-end gap-2">
                              <button
                                type="button"
                                onClick={handleCancelEditMessage}
                                className="min-h-[36px] rounded-xl border border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleSaveAndResendMessage(msg.id)
                                }
                                disabled={
                                  !editingDraft.trim() &&
                                  !msg.image &&
                                  !msg.document &&
                                  !msg.textAttachment
                                }
                                className="min-h-[36px] rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
                              >
                                Save & Resend
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="whitespace-pre-wrap text-[15px] leading-relaxed">
                            {msg.content}
                          </p>
                        )}
                      </div>

                      {!isEditingThis && !isStreaming && (
                        <div className="mt-1 flex items-center gap-1 pr-1 opacity-85 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => handleStartEditMessage(msg)}
                            aria-label="Edit and resend message"
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>Edit</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                }

                const isSpeakingThis = activeReadId === msg.id;
                const isLoadingVoice =
                  isSpeakingThis && readStatus === "loading";
                const isPlayingVoice =
                  isSpeakingThis && readStatus === "playing";
                const isPendingStream =
                  isLastMessage && isStreaming && msg.content.length === 0;
                const prevMessage = idx > 0 ? messages[idx - 1] : null;
                const prevHadMedia = Boolean(
                  prevMessage?.image ||
                    prevMessage?.document ||
                    prevMessage?.textAttachment
                );

                return (
                  <article key={msg.id} className="flex items-start gap-3.5">
                    <BrandMark size="sm" className="mt-0.5 shadow-2xs" />
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex flex-wrap items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                        <span className="font-semibold text-neutral-950 dark:text-neutral-100">
                          {OFFICIAL_APP_NAME}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{modeMeta}</span>
                        {msg.usedWebResearch && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-blue-600 dark:text-sky-400">
                              <Globe2 className="h-3 w-3" />
                              Researched
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {formatRelativeTime(msg.createdAt)}
                        </span>
                      </div>

                      <div
                        className={
                          msg.isError
                            ? "rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-red-900 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200"
                            : "text-slate-900 dark:text-slate-100"
                        }
                      >
                        {isPendingStream ? (
                          <div className="flex items-center gap-2 py-2 text-sm text-slate-500 dark:text-slate-400">
                            <Loader2 className="h-4 w-4 animate-spin text-blue-600 dark:text-sky-400" />
                            <span>
                              {prevHadMedia
                                ? "Reading attachment & thinking..."
                                : isResearchActive || msg.mode === "research"
                                  ? "Searching public sources & thinking..."
                                  : "Thinking..."}
                            </span>
                          </div>
                        ) : (
                          <MarkdownMessage content={msg.content} />
                        )}

                        {msg.isError && !isStreaming && (
                          <div className="mt-3">
                            <button
                              type="button"
                              onClick={() => void handleRegenerateResponse(msg.id)}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-red-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-red-700"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Try Again</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Verified Public Sources Cards */}
                      {msg.sources && msg.sources.length > 0 && !msg.isError && (
                        <div className="mt-3 rounded-2xl border border-neutral-200/80 bg-neutral-50/80 p-3 dark:border-neutral-800 dark:bg-[#13161E]">
                          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
                            <Globe2 className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                            <span>Verified Sources ({msg.sources.length})</span>
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {msg.sources
                              .filter((src) => isSafeHttpUrl(src.url))
                              .map((src, sIdx) => (
                                <a
                                  key={`${msg.id}-src-${sIdx}`}
                                  href={src.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex max-w-full items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-neutral-700 transition-colors hover:border-blue-500/40 hover:text-blue-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:text-sky-300"
                                >
                                  <span className="truncate max-w-[200px]">
                                    {src.title}
                                  </span>
                                  <span className="text-[10px] text-neutral-400">
                                    · {src.source}
                                  </span>
                                  <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
                                </a>
                              ))}
                          </div>
                        </div>
                      )}

                      {msg.content.trim().length > 0 && !msg.isError && (
                        <div className="mt-2 flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              void playReadAloud(msg.id, msg.content)
                            }
                            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                              isPlayingVoice || isLoadingVoice
                                ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-sky-300"
                                : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                            }`}
                          >
                            {isLoadingVoice ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                <span>Preparing...</span>
                              </>
                            ) : isPlayingVoice ? (
                              <>
                                <Square className="h-3 w-3 fill-current" />
                                <span>Stop {activeVoiceObj.name}</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="h-3.5 w-3.5" />
                                <span>Listen ({activeVoiceObj.name})</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              void handleCopyMessage(msg.id, msg.content)
                            }
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white whitespace-nowrap shrink-0"
                          >
                            {copiedMessageId === msg.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>

                          {!isStreaming && (
                            <button
                              type="button"
                              onClick={() =>
                                void handleRegenerateResponse(msg.id)
                              }
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white whitespace-nowrap shrink-0"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Regenerate</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          )}
        </main>

        {/* Floating ChatGPT-Inspired Message Composer (Chat Workspace Only) */}
        {activeWorkspace === "chat" && (
          <footer className="shrink-0 bg-white/95 px-3 pt-1 pb-safe dark:bg-[#0B0D11]/95 sm:px-6">
            <div className="mx-auto w-full max-w-3xl space-y-2">
              {/* Voice / Notice Alert */}
              {(voiceError || uiNotice || readError) && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
                  <span>{voiceError || uiNotice || readError}</span>
                  <button
                    type="button"
                    onClick={() => {
                      clearVoiceError();
                      setUiNotice(null);
                    }}
                    aria-label="Dismiss notice"
                    className="flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg hover:bg-amber-200/50 dark:hover:bg-amber-900/50"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Active Microphone Recording / Transcribing Bar */}
              {voiceState !== "idle" && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/45 dark:text-blue-200">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {voiceState === "listening"
                        ? "Listening with microphone..."
                        : voiceState === "recording"
                          ? "Recording voice message..."
                          : "Transcribing your voice..."}
                    </p>
                    {interimHint && (
                      <p className="mt-0.5 truncate text-blue-700 dark:text-blue-300">
                        {interimHint}
                      </p>
                    )}
                  </div>
                  {voiceState !== "transcribing" && (
                    <button
                      type="button"
                      onClick={stopListening}
                      className="min-h-[36px] rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
                    >
                      Stop
                    </button>
                  )}
                </div>
              )}

              {/* Composer Container + Adjacent One-Tap Live Voice Trigger */}
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1 rounded-[26px] border border-neutral-200 bg-[#F4F4F6] px-3 pt-2.5 pb-2 shadow-xs transition-colors focus-within:border-blue-600/60 focus-within:bg-white dark:border-neutral-800 dark:bg-[#171A21] dark:focus-within:border-blue-500/60 dark:focus-within:bg-[#1C2029]">
                  {/* Attached Image, PDF, or Text/Data Preview Card */}
                  {attachment && (
                    <div className="mb-2 space-y-2 rounded-2xl border border-neutral-200 bg-white p-2.5 dark:border-neutral-700 dark:bg-neutral-800/80">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          {attachment.kind === "image" ? (
                            <img
                              src={attachment.previewUrl}
                              alt={attachment.name}
                              referrerPolicy="no-referrer"
                              className="h-11 w-11 rounded-xl border border-neutral-200 object-cover dark:border-neutral-700"
                            />
                          ) : attachment.kind === "pdf" ? (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                              <FileText className="h-5 w-5" />
                            </div>
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                              <FileCode2 className="h-5 w-5" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                              {attachment.name}
                            </p>
                            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                              {attachment.kind === "pdf"
                                ? `PDF Document${attachment.sizeBytes ? ` · ${formatFileSize(attachment.sizeBytes)}` : ""}`
                                : attachment.kind === "text"
                                  ? `${attachment.previewSummary || "Data / Code"}${attachment.sizeBytes ? ` · ${formatFileSize(attachment.sizeBytes)}` : ""}`
                                  : `Image attached${attachment.sizeBytes ? ` · ${formatFileSize(attachment.sizeBytes)}` : ""}`}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setAttachment(null)}
                          aria-label="Remove attachment"
                          className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-700"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      {attachment.kind === "pdf" && !isStreaming && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              void sendMessage(
                                "Summarize this attached PDF document clearly with its main points."
                              )
                            }
                            className="min-h-[32px] rounded-xl border border-blue-200 bg-blue-50/70 px-2.5 text-[11px] font-medium text-blue-700 transition-colors hover:bg-blue-100 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-900/60"
                          >
                            Summarize PDF
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void sendMessage(
                                "List the key takeaways and any questions or action items from this PDF."
                              )
                            }
                            className="min-h-[32px] rounded-xl border border-neutral-200 bg-neutral-50 px-2.5 text-[11px] font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
                          >
                            Key takeaways
                          </button>
                        </div>
                      )}

                      {attachment.kind === "text" && !isStreaming && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              void sendMessage(
                                `Analyze ${attachment.name}: summarize key statistics, patterns, or structure.`,
                                "coding"
                              )
                            }
                            className="min-h-[32px] rounded-xl border border-blue-200 bg-blue-50/70 px-2.5 text-[11px] font-medium text-blue-700 transition-colors hover:bg-blue-100 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-900/60"
                          >
                            Analyze data / code
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void sendMessage(
                                `Check ${attachment.name} for errors, edge cases, or improvements.`,
                                "coding"
                              )
                            }
                            className="min-h-[32px] rounded-xl border border-neutral-200 bg-neutral-50 px-2.5 text-[11px] font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
                          >
                            Find issues &amp; fix
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <textarea
                    ref={textareaRef}
                    rows={1}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={
                      attachment?.kind === "pdf"
                        ? "Ask a question about this PDF or tap Summarize..."
                        : attachment?.kind === "text"
                          ? "Ask about this CSV, JSON, text, or code file..."
                          : attachment?.kind === "image"
                            ? "Ask a question about this photo..."
                            : currentModeObj.placeholder
                    }
                    aria-label="Message MLINDOS INTELLIGENCE AI"
                    className="max-h-36 min-h-[42px] w-full resize-none bg-transparent px-2 py-1.5 text-[15px] leading-snug text-neutral-950 placeholder:text-neutral-500 focus:outline-none dark:text-white dark:placeholder:text-neutral-400"
                  />

                  {/* Composer Bottom Action Bar */}
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1">
                      {/* Hidden Native Inputs for Camera, Image, PDF, and CSV/Text/Code */}
                      <input
                        ref={cameraInputRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleImageFileChange}
                        className="hidden"
                      />
                      <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageFileChange}
                        className="hidden"
                      />
                      <input
                        ref={pdfInputRef}
                        type="file"
                        accept="application/pdf,.pdf"
                        onChange={handlePdfFileChange}
                        className="hidden"
                      />
                      <input
                        ref={textInputRef}
                        type="file"
                        accept=".txt,.md,.csv,.tsv,.json,.js,.jsx,.ts,.tsx,.py,.html,.css,.sql,.xml,.yaml,.yml,.log,text/*"
                        onChange={handleTextFileChange}
                        className="hidden"
                      />

                      <div ref={attachMenuContainerRef} className="relative">
                        <button
                          type="button"
                          onClick={() => setIsAttachMenuOpen((o) => !o)}
                          aria-label="Attach photo, PDF, or CSV/code file"
                          aria-expanded={isAttachMenuOpen}
                          title="Attach photo, PDF, or data/code file"
                          className={`flex min-h-[42px] min-w-[42px] items-center justify-center rounded-full transition-colors ${
                            isAttachMenuOpen
                              ? "bg-blue-600 text-white"
                              : "text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-950 dark:text-neutral-300 dark:hover:bg-neutral-700/70 dark:hover:text-white"
                          }`}
                        >
                          <Paperclip className="h-4.5 w-4.5" />
                        </button>

                        {isAttachMenuOpen && (
                          <div
                            role="menu"
                            aria-label="Attachment options"
                            className="absolute bottom-13 left-0 z-40 w-68 rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-xl dark:border-neutral-700 dark:bg-[#191D26]"
                          >
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => cameraInputRef.current?.click()}
                              className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800"
                            >
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                                <Camera className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-neutral-900 dark:text-white">
                                  Take Photo
                                </p>
                                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                                  Open camera for questions
                                </p>
                              </div>
                            </button>

                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => imageInputRef.current?.click()}
                              className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800"
                            >
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                                <ImagePlus className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-neutral-900 dark:text-white">
                                  Upload Image
                                </p>
                                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                                  Gallery photo or screenshot
                                </p>
                              </div>
                            </button>

                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => pdfInputRef.current?.click()}
                              className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800"
                            >
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                                <FileText className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-neutral-900 dark:text-white">
                                  Upload PDF Document
                                </p>
                                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                                  Summarize or ask questions (max 10 MB)
                                </p>
                              </div>
                            </button>

                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => textInputRef.current?.click()}
                              className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800"
                            >
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                                <FileCode2 className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-neutral-900 dark:text-white">
                                  Upload CSV / Text / Code
                                </p>
                                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                                  CSV, JSON, TXT, Python, JS/TS, SQL (max 512 KB)
                                </p>
                              </div>
                            </button>
                          </div>
                        )}
                      </div>

                      <label className="sr-only" htmlFor="chat-focus-mode">
                        Conversation focus mode
                      </label>
                      <select
                        id="chat-focus-mode"
                        value={activeMode}
                        onChange={(e) =>
                          handleSelectMode(e.target.value as StudyModeId)
                        }
                        className="min-h-[36px] max-w-[132px] truncate rounded-xl border border-neutral-200/90 bg-white px-2.5 text-xs font-medium text-neutral-700 focus:border-blue-600 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800/80 dark:text-neutral-200"
                      >
                        {STUDY_MODES.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.shortLabel}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => setWebResearchThisTurn((v) => !v)}
                        aria-pressed={isResearchActive}
                        title="Include live public web research & source links"
                        className={`inline-flex min-h-[36px] items-center gap-1 rounded-xl border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          isResearchActive
                            ? "border-blue-600 bg-blue-600 text-white"
                            : "border-neutral-200/90 bg-white text-neutral-600 hover:border-blue-500/40 hover:text-blue-700 dark:border-neutral-700 dark:bg-neutral-800/80 dark:text-neutral-300 dark:hover:text-sky-300"
                        }`}
                      >
                        <Globe2 className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Research</span>
                      </button>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={toggleListening}
                        disabled={voiceState === "transcribing"}
                        aria-label={
                          voiceState === "idle"
                            ? "Start microphone voice input"
                            : "Stop microphone voice input"
                        }
                        title="Voice to text"
                        className={`flex min-h-[42px] min-w-[42px] items-center justify-center rounded-full transition-colors ${
                          voiceState === "listening" ||
                          voiceState === "recording"
                            ? "bg-red-600 text-white hover:bg-red-700"
                            : voiceState === "transcribing"
                              ? "bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300"
                              : "text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-950 dark:text-neutral-300 dark:hover:bg-neutral-700/70 dark:hover:text-white"
                        }`}
                      >
                        {voiceState === "transcribing" ? (
                          <Loader2 className="h-4.5 w-4.5 animate-spin" />
                        ) : voiceState === "listening" ||
                          voiceState === "recording" ? (
                          <Square className="h-4 w-4 fill-current" />
                        ) : (
                          <Mic className="h-4.5 w-4.5" />
                        )}
                      </button>

                      {isStreaming ? (
                        <button
                          type="button"
                          onClick={handleStopStreaming}
                          aria-label="Stop response"
                          className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-950 text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
                        >
                          <Square className="h-4 w-4 fill-current" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void sendMessage()}
                          disabled={!input.trim() && !attachment}
                          aria-label="Send message"
                          className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-950 text-white transition-colors hover:bg-blue-600 disabled:bg-neutral-200 disabled:text-neutral-400 dark:bg-white dark:text-neutral-950 dark:hover:bg-blue-500 dark:hover:text-white dark:disabled:bg-neutral-800 dark:disabled:text-neutral-600"
                        >
                          <ArrowUp className="h-5 w-5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Dedicated One-Tap Live Voice Chat Button right beside the input */}
                <button
                  type="button"
                  onClick={handleOpenLiveVoice}
                  aria-label="Start Live Voice Chat"
                  title="One-tap Live Voice Chat"
                  className="mb-1 flex h-[54px] shrink-0 items-center justify-center gap-2 rounded-full bg-neutral-950 px-4 text-xs font-semibold text-white ring-1 ring-blue-500/40 shadow-sm transition-transform hover:scale-[1.02] hover:bg-neutral-900 active:scale-[0.98] dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-100 whitespace-nowrap"
                >
                  <AudioLines className="h-5 w-5 text-blue-500 dark:text-blue-600" />
                  <span className="hidden sm:inline">Live Voice</span>
                </button>
              </div>

              <p className="hidden text-center text-[11px] text-neutral-400 dark:text-neutral-500 sm:block">
                {OFFICIAL_APP_NAME} · {CREATOR_CREDIT}
              </p>
            </div>
          </footer>
        )}
      </div>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        theme={theme}
        onChangeTheme={setTheme}
        preferredLanguage={preferredLanguage}
        onChangeLanguage={setPreferredLanguage}
        memoryEnabled={memoryEnabled}
        memoryCount={memories.length}
        onToggleMemoryEnabled={() => setMemoryEnabled((v) => !v)}
        onOpenMemoryManager={() => {
          setIsSettingsOpen(false);
          setActiveWorkspace("planner");
        }}
        webResearchDefault={webResearchDefault}
        onToggleWebResearchDefault={() =>
          setWebResearchDefault((prev) => {
            const next = !prev;
            setWebResearchThisTurn(next);
            return next;
          })
        }
        selectedVoiceId={voiceId}
        onSelectVoice={setVoiceId}
        playbackRate={playbackRate}
        onChangePlaybackRate={setPlaybackRate}
        autoRead={autoRead}
        onToggleAutoRead={() => setAutoRead((prev) => !prev)}
        activeReadId={activeReadId}
        readStatus={readStatus}
        onPreviewVoice={(id, sampleLine) =>
          void playReadAloud(`preview-${id}`, sampleLine, id)
        }
        sessionCount={sessions.length}
        onClearAllChats={handleClearAllChats}
        onExportLocalData={handleExportLocalData}
        onWipeAllData={handleWipeAllData}
      />

      <AboutMlindosModal
        isOpen={isAboutModalOpen}
        onClose={() => setIsAboutModalOpen(false)}
      />

      <LiveVoiceModal
        isOpen={liveVoice.isOpen}
        phase={liveVoice.phase}
        engine={liveVoice.engine}
        isMuted={liveVoice.isMuted}
        audioLevel={liveVoice.audioLevel}
        statusNote={liveVoice.statusNote}
        errorMessage={liveVoice.errorMessage}
        transcripts={liveVoice.transcripts}
        selectedVoiceId={voiceId}
        onChangeVoice={(id) => {
          setVoiceId(id);
          liveVoice.changeVoice(id);
        }}
        onToggleMute={liveVoice.toggleMute}
        onInterrupt={liveVoice.interruptAi}
        onSendText={(text) => void liveVoice.sendTextMessage(text)}
        onEnd={liveVoice.endConversation}
        onRetry={handleOpenLiveVoice}
      />
    </div>
  );
}
