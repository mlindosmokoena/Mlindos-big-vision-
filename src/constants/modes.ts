import type { StudyMode, VoiceOption } from "../types/assistant";

export const FOUNDER_PORTRAIT_URL =
  "/assets/aistudio/file_00000000b1c0820e92286dec2220937c_154262a4.webp";

export const FOUNDER_DESTINY_URL =
  "/assets/aistudio/file_00000000a3b8820eb0fbecee2cebeef1_07aba061.webp";

export const OFFICIAL_APP_NAME = "MLINDOS INTELLIGENCE AI";
export const CREATOR_CREDIT = "BUILT BY MLINDOS MR AI GUMEDE AND TEAM";
export const OFFICIAL_SLOGAN =
  "CREATE MY OWN DESTINY WITHOUT COMMITTING A CRIME.";

export const ABOUT_STORY_PARAGRAPHS = [
  "MLINDOS INTELLIGENCE AI was built by MLINDOS MR AI GUMEDE AND TEAM.",
  "It started with a vision to create an intelligent assistant that could help students, families, businesses and people everywhere.",
  "Through creativity, determination, teamwork and the use of existing artificial intelligence technologies, we brought this vision to life.",
  "ChatGPT helped with planning, ideas and development guidance. Google AI Studio and Gemini helped turn our instructions into an application.",
  "MLINDOS INTELLIGENCE AI is designed to help people learn, communicate, solve problems, create ideas and discover new opportunities.",
  "Our mission is to make intelligent technology useful and accessible to everyone.",
  "We believe that big dreams can become reality through knowledge, innovation and teamwork.",
];

export const FOUNDER_PROFILE = {
  publicName: "MLINDOS MR AI",
  realName: "Lindelani Mohale",
  born: "4 November 2004",
  birthplace: "Edendale Hospital, Pietermaritzburg, South Africa",
  creatorCredit: CREATOR_CREDIT,
  motto: OFFICIAL_SLOGAN,
  whatsappDisplay: "+27 75 425 1624",
  whatsappUrl: "https://wa.me/27754251624",
} as const;

export const LANGUAGE_OPTIONS: {
  id: string;
  label: string;
  speechLang: string;
}[] = [
  { id: "auto", label: "Auto-detect", speechLang: "en-ZA" },
  { id: "English", label: "English", speechLang: "en-ZA" },
  { id: "isiZulu", label: "isiZulu", speechLang: "zu-ZA" },
  { id: "isiXhosa", label: "isiXhosa", speechLang: "xh-ZA" },
  { id: "Sesotho", label: "Sesotho", speechLang: "st-ZA" },
  { id: "Setswana", label: "Setswana", speechLang: "tn-ZA" },
  { id: "Sepedi (Northern Sotho)", label: "Sepedi", speechLang: "nso-ZA" },
  { id: "Afrikaans", label: "Afrikaans", speechLang: "af-ZA" },
  { id: "Xitsonga", label: "Xitsonga", speechLang: "ts-ZA" },
  { id: "siSwati", label: "siSwati", speechLang: "ss-ZA" },
  { id: "Tshivenda", label: "Tshivenda", speechLang: "ve-ZA" },
  { id: "isiNdebele", label: "isiNdebele", speechLang: "nr-ZA" },
  { id: "Kiswahili", label: "Kiswahili", speechLang: "sw-KE" },
  { id: "Shona", label: "Shona", speechLang: "sn-ZW" },
  { id: "Yoruba", label: "Yoruba", speechLang: "yo-NG" },
  { id: "Igbo", label: "Igbo", speechLang: "ig-NG" },
  { id: "Hausa", label: "Hausa", speechLang: "ha-NG" },
  { id: "Amharic", label: "Amharic", speechLang: "am-ET" },
  { id: "French", label: "French", speechLang: "fr-FR" },
  { id: "Portuguese", label: "Portuguese", speechLang: "pt-PT" },
  { id: "Spanish", label: "Spanish", speechLang: "es-ES" },
];

export const STUDY_MODES: StudyMode[] = [
  {
    id: "everyday",
    label: "General Assistant",
    shortLabel: "General",
    tagline:
      "Human-style conversation for everyday questions, business, career, creativity, and stories.",
    placeholder: "Ask anything or share what you are working on...",
    starterPrompts: [
      "Who created MLINDOS INTELLIGENCE AI?",
      "Help me build a realistic study and business plan",
      "Explain how mobile data savings work on Android phones",
    ],
  },
  {
    id: "problem_solver",
    label: "Real-Life Problem Solver",
    shortLabel: "Problem Solver",
    tagline:
      "Analyzes situations step by step, weighs real options, and builds a practical action plan.",
    placeholder: "Describe your situation, challenge, or decision...",
    starterPrompts: [
      "I lost an important client/income stream this month. Help me build a 14-day recovery plan.",
      "How do I resolve a serious disagreement with my business partner calmly?",
      "Help me weigh starting a small side business while studying full-time.",
    ],
  },
  {
    id: "legal",
    label: "Legal Info (SA & Global)",
    shortLabel: "Legal Info",
    tagline:
      "South African law first (Constitution, LRA, CPA, POPIA, Rental Act) plus global legal references.",
    placeholder: "Ask a South African or international legal question...",
    starterPrompts: [
      "What are my rights under the South African Consumer Protection Act if a product is faulty?",
      "Explain unfair dismissal and how the CCMA process works in South Africa",
      "What does POPIA require from a small business collecting customer numbers?",
    ],
  },
  {
    id: "research",
    label: "Internet Research",
    shortLabel: "Web Research",
    tagline:
      "Searches live public references and reads pasted URLs with clickable source citations.",
    placeholder: "Ask a research question or paste a https:// link to analyze...",
    starterPrompts: [
      "Research the history and goals of South Africa's National Development Plan",
      "Find recent public references on renewable solar energy growth in South Africa",
      "Summarize https://www.gov.za/documents/acts and explain how to look up SA laws",
    ],
  },
  {
    id: "homework",
    label: "Homework Support",
    shortLabel: "Homework",
    tagline: "Step-by-step tutoring that helps you understand every assignment.",
    placeholder: "Ask a homework question or attach a photo/PDF of your worksheet...",
    starterPrompts: [
      "Explain the causes of the Industrial Revolution in simple steps",
      "Help me check my approach to this essay question",
      "How do I summarize a textbook chapter without copying it?",
    ],
  },
  {
    id: "math",
    label: "Mathematics",
    shortLabel: "Math",
    tagline: "Algebra, calculus, geometry, statistics, and arithmetic with verified steps.",
    placeholder: "Type a math problem or snap a photo of an equation...",
    starterPrompts: [
      "Solve 2x² - 5x - 3 = 0 step by step and check both roots",
      "Explain trigonometry sine, cosine, and tangent with an example",
      "How do compound interest formulas work year by year?",
    ],
  },
  {
    id: "science",
    label: "Science Explorer",
    shortLabel: "Science",
    tagline: "Physics, chemistry, and biology made intuitive with clear equations.",
    placeholder: "Ask a physics, chemistry, or biology question...",
    starterPrompts: [
      "Walk me through photosynthesis: light reactions vs. Calvin cycle",
      "Explain Newton's three laws using everyday examples",
      "How do I balance chemical equations reliably?",
    ],
  },
  {
    id: "coding",
    label: "Coding & Data Analysis",
    shortLabel: "Code & Data",
    tagline: "Debug code, write scripts, and analyze CSV, JSON, SQL, or log files.",
    placeholder: "Paste code, ask a bug question, or attach a CSV/JSON/code file...",
    starterPrompts: [
      "Write a clean Python script to clean a CSV file and calculate totals",
      "Explain SQL JOINs with simple practical table examples",
      "Review my JavaScript async/await code for edge-case bugs",
    ],
  },
  {
    id: "language",
    label: "Multilingual & African Languages",
    shortLabel: "Languages",
    tagline: "isiZulu, isiXhosa, Sesotho, Setswana, Sepedi, Kiswahili, Yoruba & global languages.",
    placeholder: "Translate, learn, or speak in isiZulu, isiXhosa, Sesotho, French...",
    starterPrompts: [
      "Teach me 8 useful everyday greetings and polite phrases in isiZulu",
      "Translate 'How can I help your business grow today?' into isiXhosa and Sesotho",
      "Help me practice conversational Kiswahili for business greetings",
    ],
  },
  {
    id: "writing",
    label: "Writing Studio",
    shortLabel: "Writing",
    tagline: "Draft, polish, outline, and sharpen essays, proposals, emails, and stories.",
    placeholder: "Paste a draft to polish or ask for a structured letter or essay...",
    starterPrompts: [
      "Help me write a polite, confident scholarship or bursary inquiry email",
      "Give me a strong 5-paragraph argumentative essay outline",
      "Proofread my paragraph for clarity without changing my voice",
    ],
  },
];

export const VOICE_OPTIONS: VoiceOption[] = [
  {
    id: "kore",
    name: "Kore",
    gender: "female",
    tone: "Warm & clear",
    sampleLine:
      "Hello! I am Kore, ready to read your study notes and answers aloud clearly.",
  },
  {
    id: "zephyr",
    name: "Zephyr",
    gender: "female",
    tone: "Bright & expressive",
    sampleLine:
      "Hi there! I am Zephyr. Let us explore your questions together step by step.",
  },
  {
    id: "charon",
    name: "Charon",
    gender: "male",
    tone: "Calm & steady",
    sampleLine:
      "Hello! I am Charon. I will walk through each explanation at a steady, clear pace.",
  },
  {
    id: "fenrir",
    name: "Fenrir",
    gender: "male",
    tone: "Crisp & confident",
    sampleLine:
      "Hey! I am Fenrir, here to help you tackle math, science, and everyday tasks.",
  },
  {
    id: "puck",
    name: "Puck",
    gender: "male",
    tone: "Friendly & upbeat",
    sampleLine:
      "Hi! I am Puck. Ask me anything whenever you are ready to learn.",
  },
];
