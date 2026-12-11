export type AppWorkspaceView =
  | "chat"
  | "planner"
  | "image"
  | "homework"
  | "cv"
  | "jobs"
  | "design";

export type StudyModeId =
  | "everyday"
  | "problem_solver"
  | "legal"
  | "research"
  | "homework"
  | "math"
  | "science"
  | "coding"
  | "language"
  | "writing";

export type VoiceGender = "female" | "male";

export type VoiceId = "kore" | "zephyr" | "charon" | "fenrir" | "puck";

export interface VoiceOption {
  id: VoiceId;
  name: string;
  gender: VoiceGender;
  tone: string;
  sampleLine: string;
}

export interface SourceReference {
  title: string;
  url: string;
  source: string;
  snippet?: string;
}

export interface ImageAttachment {
  kind: "image";
  mimeType: string;
  data: string;
  previewUrl: string;
  name: string;
  sizeBytes?: number;
}

export interface PdfAttachment {
  kind: "pdf";
  mimeType: "application/pdf";
  data: string;
  name: string;
  sizeBytes: number;
}

export interface TextDataAttachment {
  kind: "text";
  mimeType: string;
  textContent: string;
  name: string;
  sizeBytes: number;
  previewSummary?: string;
}

export type ComposerAttachment =
  | ImageAttachment
  | PdfAttachment
  | TextDataAttachment;

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  mode: StudyModeId;
  image?: {
    mimeType: string;
    data: string;
    name?: string;
  };
  document?: {
    mimeType: string;
    data?: string;
    name: string;
    sizeBytes?: number;
  };
  textAttachment?: {
    mimeType: string;
    textContent?: string;
    name: string;
    sizeBytes?: number;
    previewSummary?: string;
  };
  sources?: SourceReference[];
  usedWebResearch?: boolean;
  isError?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  mode: StudyModeId;
  messages: ChatMessage[];
  updatedAt: number;
  isPrivate?: boolean;
}

export interface StudyMode {
  id: StudyModeId;
  label: string;
  shortLabel: string;
  tagline: string;
  placeholder: string;
  starterPrompts: string[];
}

export interface MemoryItem {
  id: string;
  text: string;
  category: "profile" | "goal" | "preference" | "study";
  createdAt: number;
}

export interface PlannerTask {
  id: string;
  title: string;
  notes?: string;
  dueAt?: string; // ISO local datetime string e.g. "2026-12-12T09:00"
  priority: "low" | "medium" | "high";
  completed: boolean;
  createdAt: number;
}

export type CvTemplateId =
  | "executive"
  | "sidebar"
  | "minimal"
  | "masthead";

export type CvColorId =
  | "blue"
  | "navy"
  | "black"
  | "white"
  | "green"
  | "red"
  | "purple"
  | "gold"
  | "pink"
  | "teal";

export interface CvEducationItem {
  id: string;
  qualification: string;
  institution: string;
  period: string;
  details: string;
}

export interface CvExperienceItem {
  id: string;
  role: string;
  company: string;
  period: string;
  details: string;
}

export interface CvReferenceItem {
  id: string;
  name: string;
  roleOrCompany: string;
  contact: string;
}

export interface CvData {
  templateId: CvTemplateId;
  colorId: CvColorId;
  fullName: string;
  jobTitle: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  summary: string;
  education: CvEducationItem[];
  experience: CvExperienceItem[];
  skills: string[];
  achievements: string[];
  references: CvReferenceItem[];
}

export type DesignCategoryId =
  | "poster"
  | "logo"
  | "invitation"
  | "business_card"
  | "social";

export type DesignLayoutId = "geometric" | "split" | "centered" | "techframe";
