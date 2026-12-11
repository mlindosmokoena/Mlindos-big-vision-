import type {
  ChatSession,
  MemoryItem,
  PlannerTask,
  VoiceId,
} from "../types/assistant";

const SESSIONS_KEY = "mlindos_vision_sessions_v1";
const PREFS_KEY = "mlindos_vision_prefs_v1";
const MEMORIES_KEY = "mlindos_personal_memories_v1";
const PLANNER_KEY = "mlindos_planner_tasks_v1";

export interface UserPreferences {
  voiceId: VoiceId;
  playbackRate: number;
  autoRead: boolean;
  theme: "light" | "dark";
  preferredLanguage: string;
  memoryEnabled: boolean;
  webResearchDefault: boolean;
}

const DEFAULT_PREFS: UserPreferences = {
  voiceId: "kore",
  playbackRate: 1.0,
  autoRead: false,
  theme: "light",
  preferredLanguage: "auto",
  memoryEnabled: false,
  webResearchDefault: false,
};

export function loadSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSessions(sessions: ChatSession[]): void {
  // Never persist private/temporary chats to device storage
  const persistable = sessions.filter((s) => !s.isPrivate);

  const sanitizeForStorage = (
    list: ChatSession[],
    stripAllMediaData: boolean
  ): ChatSession[] =>
    list.map((session) => ({
      ...session,
      messages: session.messages.map((m) => {
        const hasLargeDoc =
          m.document?.data && m.document.data.length > 220_000;
        const hasLargeImg = m.image?.data && m.image.data.length > 350_000;
        const hasLargeText =
          m.textAttachment?.textContent &&
          m.textAttachment.textContent.length > 100_000;
        return {
          ...m,
          image: m.image
            ? stripAllMediaData || hasLargeImg
              ? {
                  mimeType: m.image.mimeType,
                  data: "",
                  name: m.image.name,
                }
              : m.image
            : undefined,
          document: m.document
            ? stripAllMediaData || hasLargeDoc
              ? {
                  mimeType: m.document.mimeType,
                  name: m.document.name,
                  sizeBytes: m.document.sizeBytes,
                }
              : m.document
            : undefined,
          textAttachment: m.textAttachment
            ? stripAllMediaData || hasLargeText
              ? {
                  mimeType: m.textAttachment.mimeType,
                  name: m.textAttachment.name,
                  sizeBytes: m.textAttachment.sizeBytes,
                  previewSummary: m.textAttachment.previewSummary,
                }
              : m.textAttachment
            : undefined,
        };
      }),
    }));

  try {
    const trimmed = sanitizeForStorage(persistable.slice(0, 30), false);
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(trimmed));
  } catch {
    try {
      const compact = sanitizeForStorage(persistable.slice(0, 15), true);
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(compact));
    } catch {
      // Ignore quota errors silently
    }
  }
}

export function loadPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) {
      const prefersDark =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-color-scheme: dark)")?.matches;
      return {
        ...DEFAULT_PREFS,
        theme: prefersDark ? "dark" : "light",
      };
    }
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      voiceId: parsed.voiceId ?? DEFAULT_PREFS.voiceId,
      playbackRate:
        typeof parsed.playbackRate === "number"
          ? parsed.playbackRate
          : DEFAULT_PREFS.playbackRate,
      autoRead: Boolean(parsed.autoRead),
      theme: parsed.theme === "dark" ? "dark" : "light",
      preferredLanguage:
        typeof parsed.preferredLanguage === "string" &&
        parsed.preferredLanguage.trim()
          ? parsed.preferredLanguage
          : DEFAULT_PREFS.preferredLanguage,
      memoryEnabled: Boolean(parsed.memoryEnabled),
      webResearchDefault: Boolean(parsed.webResearchDefault),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

export function loadMemories(): MemoryItem[] {
  try {
    const raw = localStorage.getItem(MEMORIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMemories(memories: MemoryItem[]): void {
  try {
    localStorage.setItem(MEMORIES_KEY, JSON.stringify(memories.slice(0, 40)));
  } catch {
    // Ignore
  }
}

export function loadPlannerTasks(): PlannerTask[] {
  try {
    const raw = localStorage.getItem(PLANNER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePlannerTasks(tasks: PlannerTask[]): void {
  try {
    localStorage.setItem(PLANNER_KEY, JSON.stringify(tasks.slice(0, 120)));
  } catch {
    // Ignore
  }
}

export function exportAllLocalData(): string {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: "MLINDOS INTELLIGENCE AI",
    preferences: loadPreferences(),
    memories: loadMemories(),
    plannerTasks: loadPlannerTasks(),
    sessions: loadSessions().map((s) => ({
      ...s,
      messages: s.messages.map((m) => ({
        ...m,
        image: m.image ? { name: m.image.name, mimeType: m.image.mimeType } : undefined,
        document: m.document
          ? {
              name: m.document.name,
              mimeType: m.document.mimeType,
              sizeBytes: m.document.sizeBytes,
            }
          : undefined,
      })),
    })),
  };
  return JSON.stringify(payload, null, 2);
}

export function wipeAllLocalData(): void {
  try {
    localStorage.removeItem(SESSIONS_KEY);
    localStorage.removeItem(MEMORIES_KEY);
    localStorage.removeItem(PLANNER_KEY);
    localStorage.removeItem("mlindos_cv_data_v1");
  } catch {
    // Ignore
  }
}

export const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB safe ceiling for free-tier inlineData
export const MAX_TEXT_DATA_BYTES = 512 * 1024; // 512 KB for CSV/JSON/TXT/Code files

const ALLOWED_TEXT_EXTS = [
  ".txt",
  ".md",
  ".csv",
  ".tsv",
  ".json",
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".py",
  ".html",
  ".css",
  ".sql",
  ".xml",
  ".yaml",
  ".yml",
  ".log",
];

export function isSupportedTextOrCodeFile(file: File): boolean {
  const lowerName = (file.name || "").toLowerCase();
  if (ALLOWED_TEXT_EXTS.some((ext) => lowerName.endsWith(ext))) {
    return true;
  }
  return (
    file.type.startsWith("text/") ||
    file.type === "application/json" ||
    file.type === "application/javascript" ||
    file.type === "application/xml"
  );
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export async function readTextOrDataFile(file: File): Promise<{
  kind: "text";
  mimeType: string;
  textContent: string;
  name: string;
  sizeBytes: number;
  previewSummary?: string;
}> {
  if (file.size > MAX_TEXT_DATA_BYTES) {
    throw new Error(
      `File is ${formatFileSize(file.size)}. Text, CSV, JSON, and code files up to 512 KB are supported.`
    );
  }
  const textContent = await file.text();
  if (!textContent.trim()) {
    throw new Error("The selected file appears to be empty.");
  }

  let previewSummary = "";
  const lower = (file.name || "").toLowerCase();
  const lines = textContent.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lower.endsWith(".csv") || lower.endsWith(".tsv")) {
    const delimiter = lower.endsWith(".tsv") ? "\t" : ",";
    const cols = lines[0]?.split(delimiter).length ?? 0;
    previewSummary = `${Math.max(0, lines.length - 1)} data rows · ${cols} columns`;
  } else {
    previewSummary = `${lines.length} lines`;
  }

  return {
    kind: "text",
    mimeType: file.type || "text/plain",
    textContent: textContent.slice(0, 60000),
    name: file.name || "notes.txt",
    sizeBytes: file.size,
    previewSummary,
  };
}

export async function readPdfFile(file: File): Promise<{
  kind: "pdf";
  mimeType: "application/pdf";
  data: string;
  name: string;
  sizeBytes: number;
}> {
  if (file.size > MAX_PDF_BYTES) {
    throw new Error(
      `PDF is ${formatFileSize(file.size)}. Please choose a PDF up to 10 MB.`
    );
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read selected PDF file."));
    reader.onload = () => {
      const result = String(reader.result ?? "");
      const commaIdx = result.indexOf(",");
      const base64Data = commaIdx >= 0 ? result.slice(commaIdx + 1) : "";
      if (!base64Data) {
        reject(new Error("Selected PDF appears to be empty."));
        return;
      }
      resolve({
        kind: "pdf",
        mimeType: "application/pdf",
        data: base64Data,
        name: file.name || "document.pdf",
        sizeBytes: file.size,
      });
    };
    reader.readAsDataURL(file);
  });
}

export async function compressImageFile(
  file: File
): Promise<{
  kind: "image";
  mimeType: string;
  data: string;
  previewUrl: string;
  name: string;
  sizeBytes: number;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read selected image."));
    reader.onload = () => {
      const dataUrl = String(reader.result ?? "");
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const maxDim = 1600;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Image processing unavailable."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressedUrl = canvas.toDataURL("image/jpeg", 0.84);
        const base64Data = compressedUrl.split(",")[1] ?? "";
        resolve({
          kind: "image",
          mimeType: "image/jpeg",
          data: base64Data,
          previewUrl: compressedUrl,
          name: file.name,
          sizeBytes: Math.round((base64Data.length * 3) / 4),
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function formatRelativeTime(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return "Yesterday";
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}
