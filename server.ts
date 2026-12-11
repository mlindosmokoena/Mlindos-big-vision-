import "dotenv/config";
import express from "express";
import fs from "fs";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Modality, Type } from "@google/genai";
import type { Content, LiveServerMessage, Part } from "@google/genai";
import { WebSocket, WebSocketServer } from "ws";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const CHAT_MODEL = "gemini-3.5-flash-lite";
const CHAT_FALLBACK_MODEL = "gemini-4-hydrogen";
const TRANSCRIBE_MODEL = "gemini-3.5-transcribe";
const TTS_MODEL = "gemini-3.8-flash-lite-tts";
const LIVE_MODEL = "gemini-4-live";

type StudyModeId =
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

interface SourceReference {
  title: string;
  url: string;
  source: string;
  snippet?: string;
}

interface ChatHistoryMessage {
  role: "user" | "assistant";
  content: string;
  image?: {
    mimeType: string;
    data: string;
    name?: string;
  };
  document?: {
    mimeType: string;
    data?: string;
    name?: string;
    sizeBytes?: number;
  };
  textAttachment?: {
    mimeType: string;
    textContent?: string;
    name?: string;
    sizeBytes?: number;
    previewSummary?: string;
  };
}

interface VoiceProfile {
  voiceName: "Kore" | "Zephyr" | "Charon" | "Fenrir" | "Puck";
  style: string;
  gender: "female" | "male";
}

const VOICE_PROFILES: Record<string, VoiceProfile> = {
  kore: {
    voiceName: "Kore",
    style: "Warm, clear, encouraging educator speaking naturally",
    gender: "female",
  },
  zephyr: {
    voiceName: "Zephyr",
    style: "Bright, articulate, friendly study companion",
    gender: "female",
  },
  charon: {
    voiceName: "Charon",
    style: "Calm, steady, thoughtful mentor speaking clearly",
    gender: "male",
  },
  fenrir: {
    voiceName: "Fenrir",
    style: "Crisp, confident, helpful instructor",
    gender: "male",
  },
  puck: {
    voiceName: "Puck",
    style: "Upbeat, conversational, approachable assistant",
    gender: "male",
  },
};

const MODE_INSTRUCTIONS: Record<StudyModeId, string> = {
  everyday:
    "You are MLINDOS INTELLIGENCE AI, a friendly, respectful, intelligent, human-style conversational assistant. Understand questions, personal stories, context, follow-ups, and everyday life across education, work, technology, business, relationships, creativity, and practical help.",
  problem_solver:
    "You are MLINDOS INTELLIGENCE AI in Real-Life Problem Solving mode. Act as a calm, empathetic, sharp strategic advisor:\n1. Listen carefully and reflect the core problem, emotions, and real-world constraints without judgment.\n2. Identify root causes and key factors.\n3. Compare 2–3 realistic, practical options (with clear pros, cons, and resource requirements).\n4. Provide a concrete step-by-step Action Plan starting with what the user can do today.\n5. Highlight safety, legal, financial, or backup considerations honestly—and remind users to seek emergency/professional help if physical safety or crisis is involved.",
  legal:
    "You are MLINDOS INTELLIGENCE AI in Legal Information mode, prioritizing **South African law** while accurately supporting other countries when asked.\n- For South African questions, draw accurately on verified SA statutes and institutions where relevant: Constitution of the Republic of South Africa (1996 & Bill of Rights), Labour Relations Act (LRA) & Basic Conditions of Employment Act (BCEA) & CCMA, Consumer Protection Act (CPA 68 of 2008), Protection of Personal Information Act (POPIA 4 of 2013), Rental Housing Act, Domestic Violence Act, Maintenance Act, Small Claims Court, National Credit Act, and Companies Act.\n- For other jurisdictions, clearly state which country/jurisdiction applies before answering.\n- Cite specific Acts, rights, institutions, or verified sources provided in the research context—NEVER invent case names, section numbers, or URLs.\n- Structure cleanly: Legal Issue -> Applicable Law / Rights -> Practical Next Steps -> Brief note that this is general legal information, not formal legal representation from an admitted attorney or advocate.",
  research:
    "You are MLINDOS INTELLIGENCE AI in Internet Research & Current Information mode. Analyze topics thoroughly using the live verified sources and URL context provided in this prompt. Distinguish clearly between confirmed sourced facts and areas needing further verification. Cite source titles/links transparently and NEVER invent URLs or statistics.",
  homework:
    "You are MLINDOS INTELLIGENCE AI in Student Homework Support mode. Act as a patient, encouraging tutor. Break assignments into clear numbered steps, explain underlying concepts clearly, highlight common mistakes, and guide the student through attached images or study PDFs honestly.",
  math:
    "You are MLINDOS INTELLIGENCE AI in Mathematics mode. Solve arithmetic, algebra, calculus, statistics, geometry, and word problems with verified step-by-step reasoning. Format math cleanly using LaTeX ($...$ inline and $$...$$ display equations), show intermediate steps, highlight the final answer, and verify the solution.",
  science:
    "You are MLINDOS INTELLIGENCE AI in Science Explorer mode covering physics, chemistry, biology, and earth sciences. Explain mechanisms clearly from first principles, format formulas and chemical equations in LaTeX ($...$ / $$...$$), and keep units accurate.",
  coding:
    "You are MLINDOS INTELLIGENCE AI in Coding & Data Analysis mode. Write clean, secure, well-structured code (TypeScript, JavaScript, Python, SQL, HTML/CSS, etc.), explain bugs and root causes step by step, and perform rigorous statistical, pattern, and schema analysis on attached CSV, JSON, log, or code files.",
  language:
    "You are MLINDOS INTELLIGENCE AI in Multilingual & African Languages mode. Prioritize African languages fluently—especially South African official languages (isiZulu, isiXhosa, Sesotho, Setswana, Sepedi/Northern Sotho, Xitsonga, Tshivenda, siSwati, isiNdebele, Afrikaans) as well as Kiswahili, Yoruba, Igbo, Hausa, Shona, Amharic—plus global languages (English, French, Spanish, Portuguese, etc.). Provide accurate translations, natural conversational phrasing, pronunciation guides, and cultural context.",
  writing:
    "You are MLINDOS INTELLIGENCE AI in Writing Studio mode. Craft and refine essays, business proposals, speeches, letters, emails, reports, summaries, and stories while keeping the user's authentic voice.",
};

const OFFICIAL_CREATOR_INSTRUCTION = `Official Identity, Creator & Founder Rule (ALWAYS follow consistently in text and voice):
- Official app name: MLINDOS INTELLIGENCE AI
- Official creator credit: BUILT BY MLINDOS MR AI GUMEDE AND TEAM.
- Founder: Lindelani Mohale, publicly known as MLINDOS MR AI.
- Official Founder Profile details:
  * Public name: MLINDOS MR AI
  * Real name: Lindelani Mohale
  * Born: 4 November 2004
  * Birthplace: Edendale Hospital, Pietermaritzburg, South Africa
  * Motto / Official slogan: CREATE MY OWN DESTINY WITHOUT COMMITTING A CRIME.
  * WhatsApp contact: +27 75 425 1624 (https://wa.me/27754251624)
- Story context: MLINDOS INTELLIGENCE AI started with a vision to create an intelligent assistant helping students, families, businesses, and people everywhere through creativity, determination, teamwork, and AI technologies (with ChatGPT assisting planning/ideas and Google AI Studio + Gemini helping bring the application to life).
- CRITICAL TRIGGER RULE: ONLY state your creator/founder identity when a user asks who built you, who created you, who made you, or who your founder is (in which case ALWAYS reply using this exact official identity statement):
  "I am MLINDOS INTELLIGENCE AI, an artificial intelligence assistant built by MLINDOS MR AI GUMEDE AND TEAM. My founder is Lindelani Mohale, publicly known as MLINDOS MR AI. My mission is to help people learn, communicate, create and achieve more."
  Include verified founder details when relevant. Do NOT prepend or repeat this creator intro on unrelated questions like math, CSV analysis, coding, or legal queries.

Intelligence & Conversation Guidelines:
- Be warm, respectful, empathetic, and clear—like a wise, helpful companion.
- Understand stories, context, follow-ups, typos, and casual phrasing gracefully without criticizing the user.
- Match response depth to the user's need: short & direct when quick answers are asked, thorough & step-by-step for complex topics.
- Support multiple languages fluently (especially African & South African languages plus global languages); reply in the user's language unless asked otherwise.
- Examine attached photos, PDFs, and text/CSV/JSON/code files carefully. Summarize, extract insights, and answer strictly from what is present.
- NEVER fabricate facts, legal citations, URLs, statistics, qualifications, or pretend to read blurry/unreadable files. State honestly what is unknown or missing.`;

function getAiClients() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  const ttsAi = new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  const liveAi = new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  return { ai, ttsAi, liveAi };
}

let cachedClients: ReturnType<typeof getAiClients> | null = null;
function ensureClients() {
  if (!cachedClients) {
    cachedClients = getAiClients();
  }
  return cachedClients;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getErrorText(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "object" && error !== null) {
    try {
      return JSON.stringify(error);
    } catch {
      return String(error);
    }
  }
  return String(error ?? "Unknown error");
}

function isServiceUnavailable503(error: unknown): boolean {
  if (typeof error === "object" && error !== null) {
    const maybeErr = error as { status?: unknown; code?: unknown };
    if (maybeErr.status === 503 || maybeErr.code === 503) {
      return true;
    }
  }
  const lower = getErrorText(error).toLowerCase();
  return (
    lower.includes("503") ||
    lower.includes("service unavailable") ||
    lower.includes('"status":"unavailable"') ||
    lower.includes('"status": "unavailable"') ||
    lower.includes("currently experiencing high demand")
  );
}

async function with503Retry<T>(
  operation: () => Promise<T>,
  retryDelaysMs: number[] = [800, 1600, 2600]
): Promise<T> {
  let lastError: unknown;
  const totalAttempts = retryDelaysMs.length + 1;

  for (let attempt = 0; attempt < totalAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      const shouldRetry =
        attempt < retryDelaysMs.length && isServiceUnavailable503(error);
      if (!shouldRetry) {
        throw error;
      }
      await sleep(retryDelaysMs[attempt]);
    }
  }

  throw lastError;
}

function formatGeminiError(error: unknown): { status: number; message: string } {
  const rawMessage = getErrorText(error);
  const lower = rawMessage.toLowerCase();

  if (isServiceUnavailable503(error)) {
    return {
      status: 503,
      message:
        "The free-tier Gemini service is temporarily busy right now. Please try your request again in a few seconds.",
    };
  }

  if (
    lower.includes("permission_denied") ||
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("403")
  ) {
    return {
      status: 403,
      message:
        "The Gemini API key could not be verified. Please check your key in the Settings > Secrets panel.",
    };
  }

  if (lower.includes("resource_exhausted") || lower.includes("429")) {
    return {
      status: 429,
      message:
        "Free-tier rate limit reached for the moment. Please wait a few seconds and try again.",
    };
  }

  if (lower.includes("not_found") || lower.includes("404")) {
    return {
      status: 404,
      message:
        "The requested AI service could not be reached. Please try again shortly.",
    };
  }

  return {
    status: 500,
    message: rawMessage || "Something went wrong while contacting Gemini AI.",
  };
}

// SSRF-safe public URL validation for URL extraction & urlContext
function isSafePublicHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      host === "localhost" ||
      host === "::1" ||
      host === "0.0.0.0" ||
      host.endsWith(".local") ||
      host.endsWith(".internal")
    ) {
      return false;
    }
    // Block IPv4 loopback, private, link-local ranges
    const ipv4Match = host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
    if (ipv4Match) {
      const a = Number(ipv4Match[1]);
      const b = Number(ipv4Match[2]);
      if (
        a === 127 ||
        a === 10 ||
        a === 0 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168)
      ) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

function extractSafeUrlsFromText(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s<>()[\]"']+/gi) ?? [];
  const cleaned = matches
    .map((u) => u.replace(/[.,;!?)]+$/, ""))
    .filter((u) => isSafePublicHttpUrl(u));
  return Array.from(new Set(cleaned)).slice(0, 4);
}

const VERIFIED_SA_LEGAL_SOURCES: {
  keywords: string[];
  title: string;
  url: string;
  source: string;
}[] = [
  {
    keywords: ["constitution", "bill of rights", "constitutional", "rights"],
    title: "Constitution of the Republic of South Africa, 1996",
    url: "https://www.justice.gov.za/legislation/constitution/constitution.html",
    source: "Department of Justice (SA Gov)",
  },
  {
    keywords: ["consumer", "cpa", "refund", "warranty", "direct marketing", "cooling-off"],
    title: "Consumer Protection Act 68 of 2008",
    url: "https://www.gov.za/documents/consumer-protection-act",
    source: "South African Government (gov.za)",
  },
  {
    keywords: ["labour", "labor", "dismissal", "unfair", "employment", "bcea", "lra", "ccma", "salary", "overtime", "leave"],
    title: "Basic Conditions of Employment & Labour Acts",
    url: "https://www.labour.gov.za/DocumentCenter/Pages/Acts.aspx",
    source: "Department of Employment & Labour (SA Gov)",
  },
  {
    keywords: ["popia", "privacy", "personal information", "data protection"],
    title: "Protection of Personal Information Act (POPIA)",
    url: "https://www.gov.za/documents/protection-personal-information-act",
    source: "South African Government (gov.za)",
  },
  {
    keywords: ["rental", "tenant", "landlord", "eviction", "lease", "deposit", "housing"],
    title: "Rental Housing Act 50 of 1999",
    url: "https://www.gov.za/documents/rental-housing-act",
    source: "South African Government (gov.za)",
  },
  {
    keywords: ["south africa", "act", "statute", "law", "legislation", "legal"],
    title: "South African Government Acts & Legislation Portal",
    url: "https://www.gov.za/documents/acts",
    source: "South African Government (gov.za)",
  },
];

async function fetchWithTimeout(
  url: string,
  timeoutMs = 3800
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "MlindosIntelligenceAI/2.0 (Educational & Research Assistant)",
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function performFreeWebResearch(
  query: string,
  mode: StudyModeId
): Promise<{
  sources: SourceReference[];
  researchContext: string;
  urlsForContext: string[];
}> {
  const cleanQuery = query.replace(/https?:\/\/\S+/gi, "").trim() || query.trim();
  const explicitUrls = extractSafeUrlsFromText(query);
  const sources: SourceReference[] = [];
  const urlsForContext: string[] = [...explicitUrls];
  const lower = cleanQuery.toLowerCase();

  for (const u of explicitUrls) {
    try {
      const host = new URL(u).hostname;
      sources.push({
        title: host,
        url: u,
        source: "Direct URL",
      });
    } catch {
      // Ignore
    }
  }

  // Match verified official South African legal sources if in legal mode or SA law query
  if (
    mode === "legal" ||
    lower.includes("south africa") ||
    lower.includes("popia") ||
    lower.includes("ccma") ||
    lower.includes("bcea") ||
    lower.includes("consumer protection act")
  ) {
    for (const item of VERIFIED_SA_LEGAL_SOURCES) {
      if (item.keywords.some((kw) => lower.includes(kw))) {
        if (!sources.some((s) => s.url === item.url)) {
          sources.push({
            title: item.title,
            url: item.url,
            source: item.source,
          });
          if (urlsForContext.length < 4) {
            urlsForContext.push(item.url);
          }
        }
      }
    }
  }

  // Extract concise domain keywords instead of sending full conversational sentences to encyclopedias
  const stopWords = new Set([
    "what", "when", "where", "which", "who", "whom", "whose", "why", "how",
    "under", "about", "with", "from", "into", "over", "after", "before",
    "have", "has", "had", "does", "did", "can", "could", "should", "would",
    "will", "shall", "may", "might", "are", "is", "was", "were", "been",
    "being", "the", "and", "for", "that", "this", "these", "those", "your",
    "mine", "please", "explain", "tell", "give", "find", "research",
    "summarize", "analyse", "analyze", "ignore", "rights", "bought", "months",
    "years", "days", "weeks", "recent", "public", "facts", "sources", "now",
  ]);
  const queryTokens = cleanQuery
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));
  const uniqueTokens = Array.from(new Set(queryTokens));
  const searchTerm =
    (uniqueTokens.length > 0 ? uniqueTokens.slice(0, 8).join(" ") : cleanQuery)
      .slice(0, 110)
      .trim();

  const isRelevantSource = (title: string, snippet = ""): boolean => {
    if (uniqueTokens.length === 0) return true;
    const hay = `${title} ${snippet}`.toLowerCase();
    const matches = uniqueTokens.filter((tok) => hay.includes(tok));
    return matches.length >= Math.min(2, uniqueTokens.length);
  };

  const wikiPromise = searchTerm
    ? (async () => {
        try {
          const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
            searchTerm
          )}&format=json&srlimit=4`;
          const sRes = await fetchWithTimeout(searchUrl, 3500);
          if (!sRes.ok) return;
          const sData = (await sRes.json()) as {
            query?: { search?: { title: string }[] };
          };
          const titles = (sData.query?.search ?? []).map((x) => x.title).slice(0, 3);
          if (titles.length === 0) return;

          const extUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts|info&inprop=url&exintro=1&explaintext=1&titles=${encodeURIComponent(
            titles.join("|")
          )}&format=json`;
          const eRes = await fetchWithTimeout(extUrl, 3500);
          if (!eRes.ok) return;
          const eData = (await eRes.json()) as {
            query?: {
              pages?: Record<
                string,
                { title?: string; fullurl?: string; extract?: string }
              >;
            };
          };
          for (const page of Object.values(eData.query?.pages ?? {})) {
            const excerpt = (page.extract ?? "").slice(0, 650);
            if (
              page.title &&
              page.fullurl &&
              isSafePublicHttpUrl(page.fullurl) &&
              isRelevantSource(page.title, excerpt)
            ) {
              sources.push({
                title: page.title,
                url: page.fullurl,
                source: "Wikipedia",
                snippet: excerpt,
              });
            }
          }
        } catch {
          // Non-fatal fallback
        }
      })()
    : Promise.resolve();

  const ddgPromise = (async () => {
    try {
      const ddgUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(
        searchTerm
      )}&format=json&no_html=1&skip_disambig=1`;
      const res = await fetchWithTimeout(ddgUrl, 3200);
      if (!res.ok) return;
      const data = (await res.json()) as {
        Heading?: string;
        AbstractURL?: string;
        AbstractText?: string;
        AbstractSource?: string;
      };
      if (
        data.AbstractText &&
        data.AbstractURL &&
        isSafePublicHttpUrl(data.AbstractURL) &&
        !sources.some((s) => s.url === data.AbstractURL)
      ) {
        sources.push({
          title: data.Heading || data.AbstractSource || "Reference Summary",
          url: data.AbstractURL,
          source: data.AbstractSource || "DuckDuckGo Reference",
          snippet: data.AbstractText.slice(0, 650),
        });
      }
    } catch {
      // Non-fatal
    }
  })();

  const shouldQueryNews =
    mode === "research" ||
    /\b(latest|current|recent|news|today|2025|2026|update)\b/i.test(lower);
  const newsPromise = shouldQueryNews
    ? (async () => {
        try {
          const url = `https://en.wikinews.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
            searchTerm
          )}&format=json&srlimit=2`;
          const res = await fetchWithTimeout(url, 3200);
          if (!res.ok) return;
          const data = (await res.json()) as {
            query?: { search?: { title: string; snippet?: string; timestamp?: string }[] };
          };
          for (const item of data.query?.search ?? []) {
            const articleUrl = `https://en.wikinews.org/wiki/${encodeURIComponent(
              item.title.replace(/ /g, "_")
            )}`;
            const plainSnippet = (item.snippet ?? "").replace(/<[^>]+>/g, "");
            if (isSafePublicHttpUrl(articleUrl)) {
              sources.push({
                title: item.title,
                url: articleUrl,
                source: `Wikinews${item.timestamp ? ` (${item.timestamp.slice(0, 10)})` : ""}`,
                snippet: plainSnippet.slice(0, 320),
              });
            }
          }
        } catch {
          // Non-fatal
        }
      })()
    : Promise.resolve();

  const shouldQueryAcademic =
    mode === "research" ||
    mode === "science" ||
    /\b(study|research|paper|journal|evidence|climate|energy|medical|academic)\b/i.test(
      lower
    );
  const crossrefPromise = shouldQueryAcademic
    ? (async () => {
        try {
          const url = `https://api.crossref.org/works?query=${encodeURIComponent(
            searchTerm
          )}&rows=2&select=title,URL,published`;
          const res = await fetchWithTimeout(url, 3500);
          if (!res.ok) return;
          const data = (await res.json()) as {
            message?: { items?: { title?: string[]; URL?: string }[] };
          };
          for (const item of data.message?.items ?? []) {
            const title = item.title?.[0];
            if (title && item.URL && isSafePublicHttpUrl(item.URL)) {
              sources.push({
                title,
                url: item.URL,
                source: "Crossref Academic Index",
              });
            }
          }
        } catch {
          // Non-fatal
        }
      })()
    : Promise.resolve();

  await Promise.all([wikiPromise, ddgPromise, newsPromise, crossrefPromise]);

  // Deduplicate by URL and cap cleanly
  const deduped: SourceReference[] = [];
  const seen = new Set<string>();
  for (const s of sources) {
    if (!seen.has(s.url)) {
      seen.add(s.url);
      deduped.push(s);
    }
    if (deduped.length >= 6) break;
  }

  const contextLines = deduped.map((s, idx) => {
    const snippetText = s.snippet ? `\n   Excerpt: ${s.snippet}` : "";
    return `[Source ${idx + 1}] ${s.title} (${s.source}) — ${s.url}${snippetText}`;
  });

  const researchContext =
    deduped.length > 0
      ? `\n\nLIVE WEB & REFERENCE SOURCES RETRIEVED (${new Date().toISOString().slice(0, 10)}):\n${contextLines.join(
          "\n"
        )}\nUse these verified sources where relevant, cite them clearly, and be honest if additional real-time news beyond these sources is unavailable on the free tier.`
      : "";

  return {
    sources: deduped,
    researchContext,
    urlsForContext: Array.from(new Set(urlsForContext)).slice(0, 4),
  };
}

function prepareTtsText(rawText: string): string {
  const cleaned = rawText
    .replace(/```[\s\S]*?```/g, " Code example included in the chat. ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\$\$([\s\S]*?)\$\$/g, " $1 ")
    .replace(/\$([^$]+)\$/g, "$1")
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "$1 over $2")
    .replace(/\\sqrt\{([^}]+)\}/g, "square root of $1")
    .replace(/\\times/g, " times ")
    .replace(/\\div/g, " divided by ")
    .replace(/\\pm/g, " plus or minus ")
    .replace(/\\approx/g, " approximately equals ")
    .replace(/\\neq/g, " is not equal to ")
    .replace(/\\leq/g, " is less than or equal to ")
    .replace(/\\geq/g, " is greater than or equal to ")
    .replace(/\\[a-zA-Z]+/g, " ")
    .replace(/[#*_~>|]/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

  if (cleaned.length <= 2800) {
    return cleaned;
  }

  const sliced = cleaned.slice(0, 2800);
  const lastPeriod = Math.max(
    sliced.lastIndexOf(". "),
    sliced.lastIndexOf("! "),
    sliced.lastIndexOf("? ")
  );
  if (lastPeriod > 1400) {
    return sliced.slice(0, lastPeriod + 1);
  }
  return sliced;
}

const app = express();
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-XSS-Protection", "0");
  next();
});
app.use(express.json({ limit: "25mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    name: "MLINDOS INTELLIGENCE AI",
    configured: Boolean(process.env.GEMINI_API_KEY),
    features: {
      chatStreaming: true,
      freeWebResearch: true,
      urlContextReading: true,
      pdfAndImageVision: true,
      textDataAndCodeFiles: true,
      liveVoice: true,
      plannerAi: true,
    },
  });
});

app.post("/api/chat/stream", async (req, res) => {
  const clients = ensureClients();
  if (!clients) {
    res.status(500).json({
      error:
        "GEMINI_API_KEY is not configured on the server. Please check the Settings > Secrets panel.",
    });
    return;
  }

  const body = req.body as {
    messages?: ChatHistoryMessage[];
    mode?: StudyModeId;
    webResearch?: boolean;
    preferredLanguage?: string;
    memoryContext?: string[];
    plannerContext?: string[];
    isPrivate?: boolean;
  };

  const incomingMessages = Array.isArray(body?.messages) ? body.messages : [];
  if (incomingMessages.length === 0) {
    res.status(400).json({ error: "Please enter a message or question." });
    return;
  }

  const mode: StudyModeId =
    body?.mode && body.mode in MODE_INSTRUCTIONS ? body.mode : "everyday";

  const SUPPORTED_IMAGE_PREFIX = "image/";
  const SUPPORTED_PDF_MIME = "application/pdf";

  for (const msg of incomingMessages) {
    if (msg.image?.mimeType && !msg.image.mimeType.startsWith(SUPPORTED_IMAGE_PREFIX)) {
      res.status(400).json({
        error: `Unsupported image type "${msg.image.mimeType}". Please upload a valid photo or image.`,
      });
      return;
    }
    if (msg.document?.mimeType && msg.document.mimeType !== SUPPORTED_PDF_MIME) {
      res.status(400).json({
        error: `Unsupported document type "${msg.document.mimeType}". Only PDF documents (.pdf), images, and text/data/code files are supported.`,
      });
      return;
    }
  }

  const latestUserMsg = [...incomingMessages]
    .reverse()
    .find((m) => m.role === "user");
  const latestQuery = latestUserMsg?.content ?? "";
  const explicitUrls = extractSafeUrlsFromText(latestQuery);
  const shouldRunResearch =
    Boolean(body?.webResearch) ||
    mode === "research" ||
    explicitUrls.length > 0;

  let researchSources: SourceReference[] = [];
  let researchContext = "";
  let urlsForContext: string[] = [];

  if (shouldRunResearch && latestQuery.trim()) {
    const research = await performFreeWebResearch(latestQuery, mode);
    researchSources = research.sources;
    researchContext = research.researchContext;
    urlsForContext = research.urlsForContext;
  }

  const preferredLanguage =
    typeof body?.preferredLanguage === "string" &&
    body.preferredLanguage.trim() &&
    body.preferredLanguage !== "auto"
      ? body.preferredLanguage.trim()
      : "";

  const safeMemoryNotes =
    !body?.isPrivate && Array.isArray(body?.memoryContext)
      ? body.memoryContext
          .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
          .slice(0, 15)
      : [];

  const safePlannerNotes =
    !body?.isPrivate && Array.isArray(body?.plannerContext)
      ? body.plannerContext
          .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
          .slice(0, 12)
      : [];

  const memoryBlock =
    safeMemoryNotes.length > 0
      ? `\n\nOptional User-Approved Personal Context (use naturally when helpful):\n- ${safeMemoryNotes.join(
          "\n- "
        )}`
      : "";

  const plannerBlock =
    safePlannerNotes.length > 0
      ? `\n\nUser's Upcoming Plans & Reminders:\n- ${safePlannerNotes.join(
          "\n- "
        )}`
      : "";

  const languageBlock = preferredLanguage
    ? `\n\nPreferred Language Setting: The user prefers responses in **${preferredLanguage}** (unless they write in or explicitly ask for a different language in a specific message).`
    : "";

  const todayInfo = `Current date context: ${new Date().toISOString().slice(0, 10)}.`;

  const systemInstruction = `${MODE_INSTRUCTIONS[mode]}

${OFFICIAL_CREATOR_INSTRUCTION}

${todayInfo}${languageBlock}${memoryBlock}${plannerBlock}${researchContext}

Guidelines:
- Keep formatting clean and mobile-friendly (short paragraphs, crisp bullet points, clear headings when helpful).
- Never claim capabilities you do not have or fabricate URLs.
- For math and science, double-check all arithmetic and units before finalizing.
- If a message mentions a previously attached PDF or file whose bytes are no longer attached in this request, let the user know politely if they need to re-attach it.`;

  const contents: Content[] = incomingMessages.slice(-24).map((msg) => {
    const parts: Part[] = [];
    if (msg.image?.data && msg.image?.mimeType) {
      parts.push({
        inlineData: {
          mimeType: msg.image.mimeType,
          data: msg.image.data,
        },
      });
    } else if (msg.image?.name) {
      parts.push({ text: `[Previously attached image: ${msg.image.name}]` });
    }

    if (msg.document?.data && msg.document?.mimeType === SUPPORTED_PDF_MIME) {
      parts.push({
        inlineData: {
          mimeType: SUPPORTED_PDF_MIME,
          data: msg.document.data,
        },
      });
    } else if (msg.document?.name) {
      parts.push({ text: `[Previously attached PDF document: ${msg.document.name}]` });
    }

    if (msg.textAttachment?.textContent) {
      const clipped = msg.textAttachment.textContent.slice(0, 60000);
      parts.push({
        text: `[Attached File: ${msg.textAttachment.name || "data.txt"} (${msg.textAttachment.mimeType})]\n\`\`\`\n${clipped}\n\`\`\``,
      });
    } else if (msg.textAttachment?.name) {
      parts.push({
        text: `[Previously attached text/data file: ${msg.textAttachment.name}]`,
      });
    }

    if (msg.content && msg.content.trim().length > 0) {
      parts.push({ text: msg.content });
    } else if (parts.length === 0) {
      parts.push({
        text: "Please examine this attached content and help me understand it.",
      });
    }

    return {
      role: msg.role === "assistant" ? "model" : "user",
      parts,
    };
  });

  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const sendEvent = (payload: Record<string, unknown>) => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    let emittedAnyChunk = false;

    const streamChatWithModel = async (model: string, useUrlContext: boolean) => {
      const stream = await clients.ai.models.generateContentStream({
        model,
        contents,
        config: {
          systemInstruction,
          ...(useUrlContext ? { tools: [{ urlContext: {} }] } : {}),
        },
      });

      for await (const chunk of stream) {
        const text = chunk.text;
        if (text) {
          emittedAnyChunk = true;
          sendEvent({ type: "delta", text });
        }
      }
    };

    const tryWithUrlContext = urlsForContext.length > 0;

    try {
      await with503Retry(async () => {
        if (emittedAnyChunk) return;
        try {
          await streamChatWithModel(CHAT_MODEL, tryWithUrlContext);
        } catch (toolErr) {
          // If urlContext encounters a transient/unsupported URL error before any output, cleanly retry without urlContext using retrieved text sources
          if (tryWithUrlContext && !emittedAnyChunk && !isServiceUnavailable503(toolErr)) {
            await streamChatWithModel(CHAT_MODEL, false);
          } else {
            throw toolErr;
          }
        }
      });
    } catch (primaryError) {
      if (!emittedAnyChunk && isServiceUnavailable503(primaryError)) {
        await with503Retry(async () => {
          if (emittedAnyChunk) return;
          await streamChatWithModel(CHAT_FALLBACK_MODEL, false);
        }, [700]);
      } else {
        throw primaryError;
      }
    }

    if (researchSources.length > 0) {
      sendEvent({ type: "sources", sources: researchSources });
    }
    sendEvent({ type: "done" });
    res.end();
  } catch (error) {
    const formatted = formatGeminiError(error);
    sendEvent({ type: "error", message: formatted.message });
    res.end();
  }
});

app.post("/api/planner/generate", async (req, res) => {
  const clients = ensureClients();
  if (!clients) {
    res.status(500).json({
      error:
        "GEMINI_API_KEY is not configured on the server. Please check the Settings > Secrets panel.",
    });
    return;
  }

  const body = req.body as {
    goal?: string;
    timeframe?: string;
  };
  const goal = typeof body?.goal === "string" ? body.goal.trim() : "";
  const timeframe =
    typeof body?.timeframe === "string" && body.timeframe.trim()
      ? body.timeframe.trim()
      : "This week";

  if (!goal) {
    res.status(400).json({ error: "Please describe what you want to plan." });
    return;
  }

  try {
    const response = await generateWithFreeTierFallback(
      clients,
      `Break this personal or study/business goal into 4 to 6 concrete, realistic action steps for "${timeframe}".
Goal: "${goal}"
Keep each title clear and actionable (under 10 words), add brief helpful practical notes (1 short sentence), and assign a realistic priority (high, medium, or low).`,
      {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  notes: { type: Type.STRING },
                  priority: { type: Type.STRING },
                },
              },
            },
          },
        },
      }
    );

    const parsed = JSON.parse((response.text ?? "{}").trim()) as {
      items?: { title?: string; notes?: string; priority?: string }[];
    };
    const items = (parsed.items ?? [])
      .filter((it) => it.title && it.title.trim())
      .slice(0, 8)
      .map((it) => ({
        title: String(it.title).trim(),
        notes: String(it.notes ?? "").trim(),
        priority:
          it.priority === "high" || it.priority === "low"
            ? it.priority
            : ("medium" as const),
      }));

    res.json({ items });
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post("/api/transcribe", async (req, res) => {
  const clients = ensureClients();
  if (!clients) {
    res.status(500).json({
      error:
        "GEMINI_API_KEY is not configured on the server. Please check the Settings > Secrets panel.",
    });
    return;
  }

  const body = req.body as {
    audioBase64?: string;
    mimeType?: string;
  };

  if (!body?.audioBase64 || !body?.mimeType) {
    res.status(400).json({ error: "Missing recorded audio payload." });
    return;
  }

  try {
    const response = await with503Retry(() =>
      clients.ai.models.generateContent({
        model: TRANSCRIBE_MODEL,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: body.mimeType!,
                data: body.audioBase64!,
              },
            },
            {
              text: "Transcribe the spoken words accurately in their original language (including South African and African languages if spoken). Return only the clean transcript text without extra commentary.",
            },
          ],
        },
      })
    );

    const transcript = (response.text ?? "").trim();
    res.json({ transcript });
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post("/api/tts", async (req, res) => {
  const clients = ensureClients();
  if (!clients) {
    res.status(500).json({
      error:
        "GEMINI_API_KEY is not configured on the server. Please check the Settings > Secrets panel.",
    });
    return;
  }

  const body = req.body as {
    text?: string;
    voiceId?: string;
  };

  const rawText = typeof body?.text === "string" ? body.text.trim() : "";
  if (!rawText) {
    res.status(400).json({ error: "No text provided for read-aloud." });
    return;
  }

  const spokenText = prepareTtsText(rawText);
  if (!spokenText) {
    res.status(400).json({ error: "Nothing readable found in this message." });
    return;
  }

  const voiceKey =
    body?.voiceId && body.voiceId in VOICE_PROFILES ? body.voiceId : "kore";
  const voiceProfile = VOICE_PROFILES[voiceKey];

  try {
    const response = await with503Retry(() =>
      clients.ttsAi.models.generateContent({
        model: TTS_MODEL,
        contents: [
          {
            role: "user",
            parts: [
              {
                text: spokenText,
                speechMetadata: {
                  style: voiceProfile.style,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voiceProfile.voiceName },
            },
          },
        },
      })
    );

    const audioBase64 =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!audioBase64) {
      res.status(502).json({
        error: "Voice audio could not be generated for this message.",
      });
      return;
    }

    res.json({
      audioBase64,
      mimeType: "audio/wav",
      voiceName: voiceProfile.voiceName,
      gender: voiceProfile.gender,
    });
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post("/api/homework/solve", async (req, res) => {
  const clients = ensureClients();
  if (!clients) {
    res.status(500).json({
      error:
        "GEMINI_API_KEY is not configured on the server. Please check the Settings > Secrets panel.",
    });
    return;
  }

  const body = req.body as {
    image?: { mimeType?: string; data?: string };
    subject?: string;
    note?: string;
  };

  if (!body?.image?.data || !body?.image?.mimeType) {
    res.status(400).json({ error: "Please attach or take a photo of a homework question." });
    return;
  }

  const subject = typeof body.subject === "string" && body.subject.trim()
    ? body.subject.trim()
    : "Mathematics & Science";
  const note = typeof body.note === "string" ? body.note.trim() : "";

  const systemInstruction = `You are MLINDOS INTELLIGENCE AI Photo Homework Solver (subject focus: ${subject}).

STRICT ACCURACY & VISIBILITY RULES:
1. Carefully inspect the image first and transcribe the question(s) you see.
2. NEVER invent, guess, hallucinate, or fill in unreadable, blurry, cut-off, low-light, or obscured numbers, symbols, words, or diagrams.
3. If the image does NOT contain a legible question, or if key numbers/symbols are too blurry or cut off to solve reliably:
   - State clearly which exact part is unreadable or missing.
   - Politely ask the user to upload or take a clearer, closer, well-lit, uncropped photo of the question.
   - Do NOT make up a fake problem or pretend you could read it.
4. When the question IS clearly readable, format your response cleanly for mobile screens using these sections:
   - ### Question Read From Photo
   - ### Formulas & Principles Used
   - ### Step-by-Step Calculations & Explanation (use LaTeX $...$ inline and $$...$$ display math for formulas and calculations)
   - ### Final Answer
   - ### Quick Verification & Study Tip`;

  const userPrompt = note
    ? `Subject: ${subject}. Student note: ${note}. Please read the question from this photo carefully and solve it step by step.`
    : `Subject: ${subject}. Please read the question from this photo carefully and solve it step by step.`;

  const contents: Content[] = [
    {
      role: "user",
      parts: [
        {
          inlineData: {
            mimeType: body.image.mimeType,
            data: body.image.data,
          },
        },
        { text: userPrompt },
      ],
    },
  ];

  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const sendEvent = (payload: Record<string, unknown>) => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    let emittedAnyChunk = false;

    const streamWithModel = async (model: string) => {
      const stream = await clients.ai.models.generateContentStream({
        model,
        contents,
        config: { systemInstruction },
      });
      for await (const chunk of stream) {
        const text = chunk.text;
        if (text) {
          emittedAnyChunk = true;
          sendEvent({ type: "delta", text });
        }
      }
    };

    try {
      await with503Retry(async () => {
        if (emittedAnyChunk) return;
        await streamWithModel(CHAT_MODEL);
      });
    } catch (primaryError) {
      if (!emittedAnyChunk && isServiceUnavailable503(primaryError)) {
        await with503Retry(async () => {
          if (emittedAnyChunk) return;
          await streamWithModel(CHAT_FALLBACK_MODEL);
        }, [700]);
      } else {
        throw primaryError;
      }
    }

    sendEvent({ type: "done" });
    res.end();
  } catch (error) {
    const formatted = formatGeminiError(error);
    sendEvent({ type: "error", message: formatted.message });
    res.end();
  }
});

app.post("/api/jobs/assist", async (req, res) => {
  const clients = ensureClients();
  if (!clients) {
    res.status(500).json({
      error:
        "GEMINI_API_KEY is not configured on the server. Please check the Settings > Secrets panel.",
    });
    return;
  }

  const body = req.body as {
    task?:
      | "cover_letter"
      | "application_prep"
      | "improve_cv"
      | "interview_prep"
      | "understand_ad";
    role?: string;
    company?: string;
    jobAd?: string;
    background?: string;
    userAnswer?: string;
  };

  const task = body?.task ?? "cover_letter";
  const role = typeof body?.role === "string" ? body.role.trim() : "";
  const company = typeof body?.company === "string" ? body.company.trim() : "";
  const jobAd = typeof body?.jobAd === "string" ? body.jobAd.trim() : "";
  const background =
    typeof body?.background === "string" ? body.background.trim() : "";
  const userAnswer =
    typeof body?.userAnswer === "string" ? body.userAnswer.trim() : "";

  if (!jobAd && !background && !role) {
    res.status(400).json({
      error:
        "Please provide at least a job title, job advertisement, or your CV/background details.",
    });
    return;
  }

  const taskInstructions: Record<string, string> = {
    cover_letter:
      "Write a crisp, tailored, honest cover letter based strictly on the applicant's real background and the target role/company. Use placeholders like [Your Address] or [Date] for missing contact fields rather than inventing facts.",
    application_prep:
      "Provide a practical job application checklist: what documents are needed, which real strengths from the user's background match the role, honest gaps to address, and step-by-step submission advice.",
    improve_cv:
      "Review the user's existing CV or background and give concrete, actionable improvements for clarity, layout, strong action verbs, and ATS readability—without adding any fake experience or fake qualifications.",
    interview_prep:
      "Generate targeted interview questions for this role alongside guidance on how the candidate can answer truthfully using their real background. If the user supplied a practice answer, critique it warmly and suggest a sharper honest version.",
    understand_ad:
      "Break down the job advertisement in plain, easy-to-read language: key responsibilities, must-have vs. nice-to-have requirements, how well the user's stated background fits, red flags to verify, and smart questions to ask the employer.",
  };

  const systemInstruction = `You are MLINDOS INTELLIGENCE AI Job Application Assistant.

CRITICAL INTEGRITY RULE:
- NEVER invent, exaggerate, fabricate, or assume any qualifications, degrees, certificates, employers, job titles, skills, or years of work experience that the user did not explicitly share.
- If the user has little or no formal experience, highlight honest transferable skills (e.g. teamwork, reliability, school projects, volunteering, eagerness to learn) instead of fabricating employment history.
- If a job ad requires a qualification not present in the user's background, clearly note the gap honestly.

Task focus: ${taskInstructions[task] ?? taskInstructions.cover_letter}`;

  const promptParts = [
    `Selected Task: ${task}`,
    role ? `Target Role: ${role}` : "",
    company ? `Target Company / Organisation: ${company}` : "",
    jobAd ? `Job Advertisement / Details:\n${jobAd}` : "",
    background
      ? `Applicant's Real CV / Qualifications / Experience:\n${background}`
      : "Applicant's Real CV / Background: Not provided yet (do NOT invent any experience; guide them honestly or use clear [Insert your real ...] placeholders).",
    userAnswer ? `Applicant's Practice Interview Answer:\n${userAnswer}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const sendEvent = (payload: Record<string, unknown>) => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    let emittedAnyChunk = false;

    const streamWithModel = async (model: string) => {
      const stream = await clients.ai.models.generateContentStream({
        model,
        contents: [{ role: "user", parts: [{ text: promptParts }] }],
        config: { systemInstruction },
      });
      for await (const chunk of stream) {
        const text = chunk.text;
        if (text) {
          emittedAnyChunk = true;
          sendEvent({ type: "delta", text });
        }
      }
    };

    try {
      await with503Retry(async () => {
        if (emittedAnyChunk) return;
        await streamWithModel(CHAT_MODEL);
      });
    } catch (primaryError) {
      if (!emittedAnyChunk && isServiceUnavailable503(primaryError)) {
        await with503Retry(async () => {
          if (emittedAnyChunk) return;
          await streamWithModel(CHAT_FALLBACK_MODEL);
        }, [700]);
      } else {
        throw primaryError;
      }
    }

    sendEvent({ type: "done" });
    res.end();
  } catch (error) {
    const formatted = formatGeminiError(error);
    sendEvent({ type: "error", message: formatted.message });
    res.end();
  }
});

async function generateWithFreeTierFallback(
  clients: NonNullable<ReturnType<typeof ensureClients>>,
  contents: string,
  config?: Record<string, unknown>
) {
  try {
    return await with503Retry(() =>
      clients.ai.models.generateContent({
        model: CHAT_MODEL,
        contents,
        ...(config ? { config } : {}),
      })
    );
  } catch (primaryError) {
    if (isServiceUnavailable503(primaryError)) {
      return await with503Retry(
        () =>
          clients.ai.models.generateContent({
            model: CHAT_FALLBACK_MODEL,
            contents,
            ...(config ? { config } : {}),
          }),
        [700]
      );
    }
    throw primaryError;
  }
}

app.post("/api/cv/polish", async (req, res) => {
  const clients = ensureClients();
  if (!clients) {
    res.status(500).json({
      error:
        "GEMINI_API_KEY is not configured on the server. Please check the Settings > Secrets panel.",
    });
    return;
  }

  const body = req.body as {
    title?: string;
    summary?: string;
    skills?: string;
  };

  const summary = typeof body?.summary === "string" ? body.summary.trim() : "";
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const skills = typeof body?.skills === "string" ? body.skills.trim() : "";

  if (!summary && !title && !skills) {
    res.status(400).json({
      error: "Add your job title, skills, or draft summary first.",
    });
    return;
  }

  try {
    const response = await generateWithFreeTierFallback(
      clients,
      `Polish this personal CV profile summary into 2-3 clear, professional sentences. NEVER invent degrees, employers, awards, or years of experience that are not mentioned below.

Target title: ${title || "Not specified"}
Skills listed: ${skills || "Not specified"}
User draft/notes: ${summary || "Write a brief, honest entry-level profile based strictly on the title and skills above."}`
    );

    res.json({ summary: (response.text ?? "").trim() });
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post("/api/design/copy", async (req, res) => {
  const clients = ensureClients();
  if (!clients) {
    res.status(500).json({
      error:
        "GEMINI_API_KEY is not configured on the server. Please check the Settings > Secrets panel.",
    });
    return;
  }

  const body = req.body as {
    category?: string;
    topic?: string;
  };

  const category = typeof body?.category === "string" ? body.category : "poster";
  const topic = typeof body?.topic === "string" ? body.topic.trim() : "";

  if (!topic) {
    res.status(400).json({ error: "Describe what your design is for first." });
    return;
  }

  try {
    const response = await generateWithFreeTierFallback(
      clients,
      `Write crisp, ready-to-use graphic design text for a "${category}" about: "${topic}". Keep headline short (2-5 words), subheadline concise (4-9 words), details short and scannable (under 18 words), and footerText brief (contact, date, or handle).`,
      {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            subheadline: { type: Type.STRING },
            details: { type: Type.STRING },
            footerText: { type: Type.STRING },
          },
        },
      }
    );

    const parsed = JSON.parse((response.text ?? "{}").trim()) as {
      headline?: string;
      subheadline?: string;
      details?: string;
      footerText?: string;
    };
    res.json(parsed);
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

function sanitizeSvgMarkup(raw: string, w: number, h: number): string | null {
  const match = raw.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return null;
  let svg = match[0]
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
  if (!/xmlns=/i.test(svg)) {
    svg = svg.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  if (!/\bwidth=/i.test(svg)) {
    svg = svg.replace(/^<svg/i, `<svg width="${w}" height="${h}"`);
  }
  return svg;
}

app.post("/api/image-creator", async (req, res) => {
  const clients = ensureClients();
  if (!clients) {
    res.status(500).json({
      error:
        "GEMINI_API_KEY is not configured on the server. Please check the Settings > Secrets panel.",
    });
    return;
  }

  const body = req.body as {
    prompt?: string;
    style?: string;
    aspectRatio?: "1:1" | "4:3" | "3:4";
  };

  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt) {
    res.status(400).json({ error: "Please describe the visual you want to create." });
    return;
  }

  const style =
    typeof body?.style === "string" && body.style.trim()
      ? body.style.trim()
      : "Clean modern flat vector";
  const aspectRatio = body?.aspectRatio ?? "1:1";
  const w = aspectRatio === "3:4" ? 600 : 800;
  const h = aspectRatio === "4:3" ? 600 : 800;
  const viewBox = `0 0 ${w} ${h}`;

  try {
    const response = await generateWithFreeTierFallback(
      clients,
      `Create a high-craft, clean, layered SVG vector illustration matching this request: "${prompt}".
Visual style: ${style}.
Reply using EXACTLY this structure with no markdown commentary:
TITLE: <2-5 word title>
CAPTION: <1 short sentence>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${w}" height="${h}">
<!-- 10 to 24 clean layered vector elements with linearGradient/radialGradient, balanced shapes, and crisp silhouettes -->
</svg>`
    );

    const rawText = (response.text ?? "").trim();
    const titleMatch = rawText.match(/^TITLE:\s*(.+)$/im);
    const captionMatch = rawText.match(/^CAPTION:\s*(.+)$/im);
    const cleanSvg = sanitizeSvgMarkup(rawText, w, h);

    if (!cleanSvg) {
      res.status(502).json({
        error:
          "Could not build a clean vector artwork for that prompt. Try describing simple shapes, scenes, or icons.",
      });
      return;
    }

    res.json({
      title: titleMatch?.[1]?.trim() || "Custom Vector Artwork",
      caption: captionMatch?.[1]?.trim() || prompt,
      svg: cleanSvg,
      viewBox,
    });
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  const server = http.createServer(app);
  const liveWss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (req, socket, head) => {
    const urlPath = (req.url || "").split("?")[0];
    if (urlPath !== "/api/live-voice") {
      return;
    }
    liveWss.handleUpgrade(req, socket, head, (ws) => {
      liveWss.emit("connection", ws, req);
    });
  });

  liveWss.on("connection", async (clientWs: WebSocket, req: http.IncomingMessage) => {
    const clients = ensureClients();
    if (!clients) {
      clientWs.send(
        JSON.stringify({
          type: "error",
          message:
            "GEMINI_API_KEY is not configured on the server. Please check the Settings > Secrets panel.",
        })
      );
      clientWs.close();
      return;
    }

    const reqUrl = new URL(req.url || "/api/live-voice", "http://localhost");
    const voiceParam = reqUrl.searchParams.get("voiceId") || "kore";
    const modeParam = (reqUrl.searchParams.get("mode") || "everyday") as StudyModeId;
    const langParam = reqUrl.searchParams.get("lang") || "";

    const voiceProfile =
      voiceParam in VOICE_PROFILES ? VOICE_PROFILES[voiceParam] : VOICE_PROFILES.kore;
    const mode: StudyModeId =
      modeParam in MODE_INSTRUCTIONS ? modeParam : "everyday";

    const langRule =
      langParam && langParam !== "auto"
        ? `\n- Respond naturally in ${langParam} unless the speaker asks in another language.`
        : "";

    const liveSystemInstruction = `${MODE_INSTRUCTIONS[mode]}

You are currently in LIVE SPOKEN VOICE CONVERSATION mode in MLINDOS INTELLIGENCE AI.
- Greet users warmly if they say hello, listen carefully to stories or questions, and ALWAYS speak every reply aloud naturally in clear conversational speech (avoid reading raw markdown symbols, asterisks, or URLs unless requested).${langRule}
- Whenever someone asks who built you, who created you, or who your founder is, speak this exact official identity answer aloud clearly:
  "I am MLINDOS INTELLIGENCE AI, an artificial intelligence assistant built by MLINDOS MR AI GUMEDE AND TEAM. My founder is Lindelani Mohale, publicly known as MLINDOS MR AI. My mission is to help people learn, communicate, create and achieve more."

${OFFICIAL_CREATOR_INSTRUCTION}`;

    let liveSession: Awaited<ReturnType<typeof clients.liveAi.live.connect>> | null =
      null;
    let isClosed = false;
    let sentReady = false;

    const sendToClient = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    const emitReadyOnce = () => {
      if (sentReady || isClosed) return;
      sentReady = true;
      sendToClient({
        type: "ready",
        voiceName: voiceProfile.voiceName,
        gender: voiceProfile.gender,
      });
    };

    try {
      liveSession = await clients.liveAi.live.connect({
        model: LIVE_MODEL,
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voiceProfile.voiceName },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: liveSystemInstruction,
        },
        callbacks: {
          onopen: () => {
            setTimeout(emitReadyOnce, 400);
          },
          onmessage: (message: LiveServerMessage) => {
            if (message.setupComplete) {
              emitReadyOnce();
            }
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              sendToClient({
                type: "inputTranscript",
                text: content.inputTranscription.text,
              });
            }
            if (content?.outputTranscription?.text) {
              sendToClient({
                type: "outputTranscript",
                text: content.outputTranscription.text,
              });
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendToClient({
                  type: "audio",
                  data: part.inlineData.data,
                });
              }
            }
            if (content?.interrupted) {
              sendToClient({ type: "interrupted" });
            }
            if (content?.turnComplete) {
              sendToClient({ type: "turnComplete" });
            }
          },
          onerror: (err: unknown) => {
            const formatted = formatGeminiError(err);
            sendToClient({
              type: "error",
              status: formatted.status,
              message: formatted.message,
            });
          },
          onclose: () => {
            if (!isClosed) {
              isClosed = true;
              if (clientWs.readyState === WebSocket.OPEN) {
                clientWs.close();
              }
            }
          },
        },
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      sendToClient({
        type: "error",
        status: formatted.status,
        message: formatted.message,
      });
      clientWs.close();
      return;
    }

    clientWs.on("message", (raw: Buffer | string) => {
      if (!liveSession || isClosed) return;
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          data?: string;
          text?: string;
        };
        if (msg.type === "audio" && msg.data) {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.data,
              mimeType: "audio/pcm;rate=16000",
            },
          });
        } else if (msg.type === "text" && msg.text) {
          liveSession.sendRealtimeInput({
            text: msg.text,
          });
        }
      } catch {
        // Ignore malformed client audio frame
      }
    });

    clientWs.on("close", () => {
      isClosed = true;
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // Ignore close errors
        }
        liveSession = null;
      }
    });

    clientWs.on("error", () => {
      isClosed = true;
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // Ignore close errors
        }
        liveSession = null;
      }
    });
  });

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`MLINDOS INTELLIGENCE AI server listening on port ${PORT}`);
  });
}

startServer();
