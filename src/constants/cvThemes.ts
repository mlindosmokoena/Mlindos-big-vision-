import type { CvColorId, CvData, CvTemplateId } from "../types/assistant";

export interface CvColorTheme {
  id: CvColorId;
  label: string;
  primary: string;
  softBg: string;
  onPrimary: string;
  swatchClass: string;
}

export const CV_COLOR_THEMES: CvColorTheme[] = [
  {
    id: "blue",
    label: "Blue",
    primary: "#1D4ED8",
    softBg: "#EFF6FF",
    onPrimary: "#FFFFFF",
    swatchClass: "bg-blue-700",
  },
  {
    id: "navy",
    label: "Navy",
    primary: "#0F2756",
    softBg: "#EEF2FF",
    onPrimary: "#FFFFFF",
    swatchClass: "bg-[#0F2756]",
  },
  {
    id: "black",
    label: "Black",
    primary: "#111827",
    softBg: "#F3F4F6",
    onPrimary: "#FFFFFF",
    swatchClass: "bg-gray-900",
  },
  {
    id: "white",
    label: "White",
    primary: "#334155",
    softBg: "#FFFFFF",
    onPrimary: "#FFFFFF",
    swatchClass: "bg-white border border-slate-300",
  },
  {
    id: "green",
    label: "Green",
    primary: "#047857",
    softBg: "#ECFDF5",
    onPrimary: "#FFFFFF",
    swatchClass: "bg-emerald-700",
  },
  {
    id: "red",
    label: "Red",
    primary: "#B91C1C",
    softBg: "#FEF2F2",
    onPrimary: "#FFFFFF",
    swatchClass: "bg-red-700",
  },
  {
    id: "purple",
    label: "Purple",
    primary: "#6D28D9",
    softBg: "#F5F3FF",
    onPrimary: "#FFFFFF",
    swatchClass: "bg-violet-700",
  },
  {
    id: "gold",
    label: "Gold",
    primary: "#B45309",
    softBg: "#FFFBEB",
    onPrimary: "#FFFFFF",
    swatchClass: "bg-amber-700",
  },
  {
    id: "pink",
    label: "Pink",
    primary: "#BE185D",
    softBg: "#FDF2F8",
    onPrimary: "#FFFFFF",
    swatchClass: "bg-pink-700",
  },
  {
    id: "teal",
    label: "Teal",
    primary: "#0F766E",
    softBg: "#F0FDFA",
    onPrimary: "#FFFFFF",
    swatchClass: "bg-teal-700",
  },
];

export const CV_TEMPLATES: {
  id: CvTemplateId;
  label: string;
  description: string;
}[] = [
  {
    id: "executive",
    label: "Executive Classic",
    description: "Clean single-column layout with crisp accent dividers.",
  },
  {
    id: "sidebar",
    label: "Split Sidebar",
    description: "Two-column layout with left skills and contact panel.",
  },
  {
    id: "masthead",
    label: "Bold Masthead",
    description: "Full-width colored header banner and structured body.",
  },
  {
    id: "minimal",
    label: "Minimalist",
    description: "Refined typographic hierarchy on clean white paper.",
  },
];

export const DEFAULT_CV_DATA: CvData = {
  templateId: "executive",
  colorId: "blue",
  fullName: "",
  jobTitle: "",
  email: "",
  phone: "",
  location: "",
  website: "",
  summary: "",
  education: [
    {
      id: "edu-1",
      qualification: "",
      institution: "",
      period: "",
      details: "",
    },
  ],
  experience: [
    {
      id: "exp-1",
      role: "",
      company: "",
      period: "",
      details: "",
    },
  ],
  skills: [],
  achievements: [],
  references: [
    {
      id: "ref-1",
      name: "",
      roleOrCompany: "",
      contact: "",
    },
  ],
};

const CV_STORAGE_KEY = "mlindos_vision_cv_draft_v1";

export function loadCvData(): CvData {
  try {
    const raw = localStorage.getItem(CV_STORAGE_KEY);
    if (!raw) return DEFAULT_CV_DATA;
    const parsed = JSON.parse(raw) as Partial<CvData>;
    return {
      ...DEFAULT_CV_DATA,
      ...parsed,
      education:
        Array.isArray(parsed.education) && parsed.education.length > 0
          ? parsed.education
          : DEFAULT_CV_DATA.education,
      experience:
        Array.isArray(parsed.experience) && parsed.experience.length > 0
          ? parsed.experience
          : DEFAULT_CV_DATA.experience,
      skills: Array.isArray(parsed.skills) ? parsed.skills : [],
      achievements: Array.isArray(parsed.achievements)
        ? parsed.achievements
        : [],
      references:
        Array.isArray(parsed.references) && parsed.references.length > 0
          ? parsed.references
          : DEFAULT_CV_DATA.references,
    };
  } catch {
    return DEFAULT_CV_DATA;
  }
}

export function saveCvData(cv: CvData): void {
  try {
    localStorage.setItem(CV_STORAGE_KEY, JSON.stringify(cv));
  } catch {
    // Ignore storage errors
  }
}

export function formatCvAsPlainText(cv: CvData): string {
  const lines: string[] = [];
  if (cv.fullName) lines.push(`Name: ${cv.fullName}`);
  if (cv.jobTitle) lines.push(`Target Role: ${cv.jobTitle}`);
  const contact = [cv.email, cv.phone, cv.location, cv.website]
    .filter(Boolean)
    .join(" | ");
  if (contact) lines.push(`Contact: ${contact}`);
  if (cv.summary) lines.push(`\nPersonal Profile:\n${cv.summary}`);

  const validEdu = cv.education.filter(
    (e) => e.qualification || e.institution
  );
  if (validEdu.length > 0) {
    lines.push("\nEducation:");
    for (const e of validEdu) {
      lines.push(
        `- ${[e.qualification, e.institution, e.period].filter(Boolean).join(" — ")}${e.details ? `: ${e.details}` : ""}`
      );
    }
  }

  const validExp = cv.experience.filter((e) => e.role || e.company);
  if (validExp.length > 0) {
    lines.push("\nWork Experience:");
    for (const e of validExp) {
      lines.push(
        `- ${[e.role, e.company, e.period].filter(Boolean).join(" — ")}${e.details ? `\n  ${e.details}` : ""}`
      );
    }
  }

  if (cv.skills.length > 0) {
    lines.push(`\nSkills:\n${cv.skills.join(", ")}`);
  }

  if (cv.achievements.length > 0) {
    lines.push(`\nAchievements:\n${cv.achievements.map((a) => `- ${a}`).join("\n")}`);
  }

  return lines.join("\n");
}
