import { useEffect, useState } from "react";
import {
  Check,
  Download,
  Eye,
  FilePenLine,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  CV_COLOR_THEMES,
  CV_TEMPLATES,
  DEFAULT_CV_DATA,
  loadCvData,
  saveCvData,
} from "../constants/cvThemes";
import type { CvData } from "../types/assistant";
import { exportCvToPdf } from "../utils/cvPdf";

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function CvCreator() {
  const [cv, setCv] = useState<CvData>(() => loadCvData());
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");
  const [skillInput, setSkillInput] = useState("");
  const [achievementInput, setAchievementInput] = useState("");
  const [isPolishing, setIsPolishing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    saveCvData(cv);
  }, [cv]);

  const activeTheme =
    CV_COLOR_THEMES.find((t) => t.id === cv.colorId) ?? CV_COLOR_THEMES[0];

  const handleAddSkill = () => {
    const items = skillInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length === 0) return;
    setCv((prev) => ({
      ...prev,
      skills: Array.from(new Set([...prev.skills, ...items])),
    }));
    setSkillInput("");
  };

  const handleAddAchievement = () => {
    const trimmed = achievementInput.trim();
    if (!trimmed) return;
    setCv((prev) => ({
      ...prev,
      achievements: [...prev.achievements, trimmed],
    }));
    setAchievementInput("");
  };

  const handlePolishSummary = async () => {
    if (isPolishing) return;
    setNotice(null);
    setIsPolishing(true);
    try {
      const response = await fetch("/api/cv/polish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: cv.jobTitle,
          summary: cv.summary,
          skills: cv.skills.join(", "),
        }),
      });
      const data = (await response.json()) as {
        summary?: string;
        error?: string;
      };
      if (!response.ok || !data.summary) {
        throw new Error(data.error || "Could not polish summary.");
      }
      setCv((prev) => ({ ...prev, summary: data.summary ?? prev.summary }));
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : "Could not polish CV summary."
      );
    } finally {
      setIsPolishing(false);
    }
  };

  const handleDownloadPdf = () => {
    if (!cv.fullName.trim()) {
      setNotice("Please enter your full name before downloading your CV PDF.");
      return;
    }
    setNotice(null);
    exportCvToPdf(cv);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2200);
  };

  const handleReset = () => {
    setCv(DEFAULT_CV_DATA);
    setNotice(null);
  };

  const contactLine = [cv.email, cv.phone, cv.location, cv.website]
    .map((s) => s.trim())
    .filter(Boolean)
    .join(" · ");

  const validExp = cv.experience.filter((e) => e.role || e.company || e.details);
  const validEdu = cv.education.filter(
    (e) => e.qualification || e.institution || e.details
  );
  const validRefs = cv.references.filter(
    (r) => r.name || r.roleOrCompany || r.contact
  );

  const previewCard = (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700">
      {/* Executive top accent bar */}
      {cv.templateId === "executive" && (
        <div
          className="h-2 w-full"
          style={{ backgroundColor: activeTheme.primary }}
        />
      )}

      {/* Bold Masthead header */}
      {cv.templateId === "masthead" && (
        <div
          className="px-6 py-5 text-white"
          style={{ backgroundColor: activeTheme.primary }}
        >
          <h3 className="font-display text-2xl font-bold">
            {cv.fullName.trim() || "Your Full Name"}
          </h3>
          {cv.jobTitle.trim() && (
            <p className="mt-0.5 text-sm text-white/90">{cv.jobTitle}</p>
          )}
          {contactLine && (
            <p className="mt-2 text-xs text-white/85">{contactLine}</p>
          )}
        </div>
      )}

      {/* Split Sidebar template */}
      {cv.templateId === "sidebar" ? (
        <div className="grid grid-cols-1 sm:grid-cols-12">
          <div
            className="space-y-4 p-5 sm:col-span-4 border-b sm:border-b-0 sm:border-r border-slate-200"
            style={{ backgroundColor: activeTheme.softBg }}
          >
            <div>
              <h3
                className="font-display text-xl font-bold"
                style={{ color: activeTheme.primary }}
              >
                {cv.fullName.trim() || "Your Full Name"}
              </h3>
              {cv.jobTitle.trim() && (
                <p className="mt-0.5 text-xs font-medium text-slate-700">
                  {cv.jobTitle}
                </p>
              )}
            </div>

            {contactLine && (
              <div>
                <p
                  className="text-[11px] font-bold tracking-wider uppercase"
                  style={{ color: activeTheme.primary }}
                >
                  Contact
                </p>
                <div className="mt-1 space-y-0.5 text-xs text-slate-700">
                  {[cv.email, cv.phone, cv.location, cv.website]
                    .filter((s) => s.trim())
                    .map((item, i) => (
                      <p key={i} className="break-words">
                        {item}
                      </p>
                    ))}
                </div>
              </div>
            )}

            {cv.skills.length > 0 && (
              <div>
                <p
                  className="text-[11px] font-bold tracking-wider uppercase"
                  style={{ color: activeTheme.primary }}
                >
                  Skills
                </p>
                <ul className="mt-1 space-y-1 text-xs text-slate-700">
                  {cv.skills.map((s) => (
                    <li key={s}>• {s}</li>
                  ))}
                </ul>
              </div>
            )}

            {cv.achievements.length > 0 && (
              <div>
                <p
                  className="text-[11px] font-bold tracking-wider uppercase"
                  style={{ color: activeTheme.primary }}
                >
                  Achievements
                </p>
                <ul className="mt-1 space-y-1 text-xs text-slate-700">
                  {cv.achievements.map((a, i) => (
                    <li key={i}>• {a}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="space-y-4 p-5 sm:col-span-8">
            {cv.summary.trim() && (
              <div>
                <h4
                  className="border-b pb-1 text-xs font-bold tracking-wider uppercase"
                  style={{
                    color: activeTheme.primary,
                    borderColor: activeTheme.primary,
                  }}
                >
                  Personal Profile
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700 whitespace-pre-wrap">
                  {cv.summary}
                </p>
              </div>
            )}

            {validExp.length > 0 && (
              <div>
                <h4
                  className="border-b pb-1 text-xs font-bold tracking-wider uppercase"
                  style={{
                    color: activeTheme.primary,
                    borderColor: activeTheme.primary,
                  }}
                >
                  Work Experience
                </h4>
                <div className="mt-2 space-y-2.5">
                  {validExp.map((exp) => (
                    <div key={exp.id}>
                      <p className="text-xs font-bold text-slate-900">
                        {[exp.role, exp.company].filter(Boolean).join(" — ")}
                      </p>
                      {exp.period && (
                        <p className="text-[11px] text-slate-500">{exp.period}</p>
                      )}
                      {exp.details && (
                        <p className="mt-0.5 text-xs text-slate-700 whitespace-pre-wrap">
                          {exp.details}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {validEdu.length > 0 && (
              <div>
                <h4
                  className="border-b pb-1 text-xs font-bold tracking-wider uppercase"
                  style={{
                    color: activeTheme.primary,
                    borderColor: activeTheme.primary,
                  }}
                >
                  Education
                </h4>
                <div className="mt-2 space-y-2.5">
                  {validEdu.map((edu) => (
                    <div key={edu.id}>
                      <p className="text-xs font-bold text-slate-900">
                        {[edu.qualification, edu.institution]
                          .filter(Boolean)
                          .join(" — ")}
                      </p>
                      {edu.period && (
                        <p className="text-[11px] text-slate-500">{edu.period}</p>
                      )}
                      {edu.details && (
                        <p className="mt-0.5 text-xs text-slate-700 whitespace-pre-wrap">
                          {edu.details}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {validRefs.length > 0 && (
              <div>
                <h4
                  className="border-b pb-1 text-xs font-bold tracking-wider uppercase"
                  style={{
                    color: activeTheme.primary,
                    borderColor: activeTheme.primary,
                  }}
                >
                  References
                </h4>
                <div className="mt-1.5 space-y-1 text-xs text-slate-700">
                  {validRefs.map((ref) => (
                    <p key={ref.id}>
                      {[ref.name, ref.roleOrCompany, ref.contact]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4 p-6">
          {(cv.templateId === "executive" || cv.templateId === "minimal") && (
            <div>
              <h3 className="font-display text-2xl font-bold text-slate-950">
                {cv.fullName.trim() || "Your Full Name"}
              </h3>
              {cv.jobTitle.trim() && (
                <p
                  className="mt-0.5 text-sm font-semibold"
                  style={{ color: activeTheme.primary }}
                >
                  {cv.jobTitle}
                </p>
              )}
              {contactLine && (
                <p className="mt-1.5 text-xs text-slate-600">{contactLine}</p>
              )}
            </div>
          )}

          {cv.summary.trim() && (
            <div>
              <h4
                className="border-b pb-1 text-xs font-bold tracking-wider uppercase"
                style={{
                  color: activeTheme.primary,
                  borderColor: activeTheme.primary,
                }}
              >
                Personal Profile
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700 whitespace-pre-wrap">
                {cv.summary}
              </p>
            </div>
          )}

          {validExp.length > 0 && (
            <div>
              <h4
                className="border-b pb-1 text-xs font-bold tracking-wider uppercase"
                style={{
                  color: activeTheme.primary,
                  borderColor: activeTheme.primary,
                }}
              >
                Work Experience
              </h4>
              <div className="mt-2 space-y-2.5">
                {validExp.map((exp) => (
                  <div key={exp.id}>
                    <p className="text-xs font-bold text-slate-900">
                      {[exp.role, exp.company].filter(Boolean).join(" — ")}
                    </p>
                    {exp.period && (
                      <p className="text-[11px] text-slate-500">{exp.period}</p>
                    )}
                    {exp.details && (
                      <p className="mt-0.5 text-xs text-slate-700 whitespace-pre-wrap">
                        {exp.details}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {validEdu.length > 0 && (
            <div>
              <h4
                className="border-b pb-1 text-xs font-bold tracking-wider uppercase"
                style={{
                  color: activeTheme.primary,
                  borderColor: activeTheme.primary,
                }}
              >
                Education
              </h4>
              <div className="mt-2 space-y-2.5">
                {validEdu.map((edu) => (
                  <div key={edu.id}>
                    <p className="text-xs font-bold text-slate-900">
                      {[edu.qualification, edu.institution]
                        .filter(Boolean)
                        .join(" — ")}
                    </p>
                    {edu.period && (
                      <p className="text-[11px] text-slate-500">{edu.period}</p>
                    )}
                    {edu.details && (
                      <p className="mt-0.5 text-xs text-slate-700 whitespace-pre-wrap">
                        {edu.details}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {cv.skills.length > 0 && (
            <div>
              <h4
                className="border-b pb-1 text-xs font-bold tracking-wider uppercase"
                style={{
                  color: activeTheme.primary,
                  borderColor: activeTheme.primary,
                }}
              >
                Skills
              </h4>
              <p className="mt-1.5 text-xs text-slate-700">
                {cv.skills.join("  ·  ")}
              </p>
            </div>
          )}

          {cv.achievements.length > 0 && (
            <div>
              <h4
                className="border-b pb-1 text-xs font-bold tracking-wider uppercase"
                style={{
                  color: activeTheme.primary,
                  borderColor: activeTheme.primary,
                }}
              >
                Achievements
              </h4>
              <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
                {cv.achievements.map((a, i) => (
                  <li key={i}>• {a}</li>
                ))}
              </ul>
            </div>
          )}

          {validRefs.length > 0 && (
            <div>
              <h4
                className="border-b pb-1 text-xs font-bold tracking-wider uppercase"
                style={{
                  color: activeTheme.primary,
                  borderColor: activeTheme.primary,
                }}
              >
                References
              </h4>
              <div className="mt-1.5 space-y-1 text-xs text-slate-700">
                {validRefs.map((ref) => (
                  <p key={ref.id}>
                    {[ref.name, ref.roleOrCompany, ref.contact]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5 pb-12 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-wider text-blue-700 dark:text-sky-400">
            TEMPLATES, COLOURS &amp; PDF EXPORT
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            Professional CV Creator
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Build and edit your CV with selectable templates and colours, then
            download it directly as an A4 PDF.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 whitespace-nowrap"
          >
            Clear Draft
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap"
          >
            {downloaded ? (
              <>
                <Check className="h-4 w-4" />
                <span>PDF Downloaded</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                <span>Download PDF</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Edit / Preview Switcher */}
      <div className="flex items-center gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab("edit")}
          className={`flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg text-xs font-semibold transition-colors ${
            mobileTab === "edit"
              ? "bg-white text-slate-950 shadow-xs dark:bg-slate-900 dark:text-white"
              : "text-slate-600 dark:text-slate-300"
          }`}
        >
          <FilePenLine className="h-4 w-4" />
          <span>Edit CV Details</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("preview")}
          className={`flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg text-xs font-semibold transition-colors ${
            mobileTab === "preview"
              ? "bg-white text-slate-950 shadow-xs dark:bg-slate-900 dark:text-white"
              : "text-slate-600 dark:text-slate-300"
          }`}
        >
          <Eye className="h-4 w-4" />
          <span>Preview &amp; PDF</span>
        </button>
      </div>

      {notice && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Editor Column */}
        <div
          className={`space-y-5 lg:col-span-7 ${
            mobileTab === "preview" ? "hidden lg:block" : ""
          }`}
        >
          {/* Template & Colour Picker */}
          <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
            <div>
              <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                1. Layout Template
              </h3>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {CV_TEMPLATES.map((tpl) => {
                  const selected = cv.templateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() =>
                        setCv((prev) => ({ ...prev, templateId: tpl.id }))
                      }
                      className={`min-h-[64px] rounded-2xl border p-3 text-left transition-colors ${
                        selected
                          ? "border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40"
                          : "border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                      }`}
                    >
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {tpl.label}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {tpl.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                2. Colour Theme ({activeTheme.label})
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {CV_COLOR_THEMES.map((theme) => {
                  const selected = cv.colorId === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() =>
                        setCv((prev) => ({ ...prev, colorId: theme.id }))
                      }
                      className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3 text-xs font-medium transition-colors ${
                        selected
                          ? "border-blue-600 bg-blue-50/70 text-slate-950 dark:border-blue-400 dark:bg-blue-950/50 dark:text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                      }`}
                    >
                      <span
                        className={`h-3.5 w-3.5 rounded-full ${theme.swatchClass}`}
                      />
                      <span>{theme.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Personal Profile */}
          <section className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
            <h3 className="text-sm font-bold text-slate-950 dark:text-white">
              3. Personal Profile
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={cv.fullName}
                onChange={(e) =>
                  setCv((prev) => ({ ...prev, fullName: e.target.value }))
                }
                placeholder="Full Name"
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
              <input
                type="text"
                value={cv.jobTitle}
                onChange={(e) =>
                  setCv((prev) => ({ ...prev, jobTitle: e.target.value }))
                }
                placeholder="Job Title / Target Role"
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
              <input
                type="email"
                value={cv.email}
                onChange={(e) =>
                  setCv((prev) => ({ ...prev, email: e.target.value }))
                }
                placeholder="Email Address"
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
              <input
                type="tel"
                value={cv.phone}
                onChange={(e) =>
                  setCv((prev) => ({ ...prev, phone: e.target.value }))
                }
                placeholder="Phone Number"
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
              <input
                type="text"
                value={cv.location}
                onChange={(e) =>
                  setCv((prev) => ({ ...prev, location: e.target.value }))
                }
                placeholder="City / Country"
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
              <input
                type="text"
                value={cv.website}
                onChange={(e) =>
                  setCv((prev) => ({ ...prev, website: e.target.value }))
                }
                placeholder="LinkedIn or Portfolio (optional)"
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="cv-summary"
                  className="text-xs font-semibold text-slate-600 dark:text-slate-400"
                >
                  Personal Summary
                </label>
                <button
                  type="button"
                  onClick={() => void handlePolishSummary()}
                  disabled={isPolishing}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-sky-300 whitespace-nowrap"
                >
                  {isPolishing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>Polish with AI</span>
                </button>
              </div>
              <textarea
                id="cv-summary"
                rows={3}
                value={cv.summary}
                onChange={(e) =>
                  setCv((prev) => ({ ...prev, summary: e.target.value }))
                }
                placeholder="Write a brief overview of your goals, strengths, and real background..."
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </section>

          {/* Work Experience */}
          <section className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                4. Work Experience
              </h3>
              <button
                type="button"
                onClick={() =>
                  setCv((prev) => ({
                    ...prev,
                    experience: [
                      ...prev.experience,
                      {
                        id: makeId("exp"),
                        role: "",
                        company: "",
                        period: "",
                        details: "",
                      },
                    ],
                  }))
                }
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-slate-100 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Role</span>
              </button>
            </div>

            {cv.experience.map((exp, idx) => (
              <div
                key={exp.id}
                className="space-y-2.5 rounded-2xl border border-slate-200 p-3 dark:border-slate-800"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    Experience {idx + 1}
                  </span>
                  {cv.experience.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setCv((prev) => ({
                          ...prev,
                          experience: prev.experience.filter(
                            (x) => x.id !== exp.id
                          ),
                        }))
                      }
                      aria-label="Remove experience"
                      className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    value={exp.role}
                    onChange={(e) =>
                      setCv((prev) => ({
                        ...prev,
                        experience: prev.experience.map((x) =>
                          x.id === exp.id ? { ...x, role: e.target.value } : x
                        ),
                      }))
                    }
                    placeholder="Job Title"
                    className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    type="text"
                    value={exp.company}
                    onChange={(e) =>
                      setCv((prev) => ({
                        ...prev,
                        experience: prev.experience.map((x) =>
                          x.id === exp.id ? { ...x, company: e.target.value } : x
                        ),
                      }))
                    }
                    placeholder="Company / Organisation"
                    className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    type="text"
                    value={exp.period}
                    onChange={(e) =>
                      setCv((prev) => ({
                        ...prev,
                        experience: prev.experience.map((x) =>
                          x.id === exp.id ? { ...x, period: e.target.value } : x
                        ),
                      }))
                    }
                    placeholder="e.g. Jan 2024 – Present"
                    className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <textarea
                  rows={2}
                  value={exp.details}
                  onChange={(e) =>
                    setCv((prev) => ({
                      ...prev,
                      experience: prev.experience.map((x) =>
                        x.id === exp.id ? { ...x, details: e.target.value } : x
                      ),
                    }))
                  }
                  placeholder="Key responsibilities and real accomplishments..."
                  className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            ))}
          </section>

          {/* Education */}
          <section className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                5. Education
              </h3>
              <button
                type="button"
                onClick={() =>
                  setCv((prev) => ({
                    ...prev,
                    education: [
                      ...prev.education,
                      {
                        id: makeId("edu"),
                        qualification: "",
                        institution: "",
                        period: "",
                        details: "",
                      },
                    ],
                  }))
                }
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-slate-100 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Education</span>
              </button>
            </div>

            {cv.education.map((edu, idx) => (
              <div
                key={edu.id}
                className="space-y-2.5 rounded-2xl border border-slate-200 p-3 dark:border-slate-800"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    Education {idx + 1}
                  </span>
                  {cv.education.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setCv((prev) => ({
                          ...prev,
                          education: prev.education.filter(
                            (x) => x.id !== edu.id
                          ),
                        }))
                      }
                      aria-label="Remove education"
                      className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    value={edu.qualification}
                    onChange={(e) =>
                      setCv((prev) => ({
                        ...prev,
                        education: prev.education.map((x) =>
                          x.id === edu.id
                            ? { ...x, qualification: e.target.value }
                            : x
                        ),
                      }))
                    }
                    placeholder="Qualification / Certificate"
                    className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    type="text"
                    value={edu.institution}
                    onChange={(e) =>
                      setCv((prev) => ({
                        ...prev,
                        education: prev.education.map((x) =>
                          x.id === edu.id
                            ? { ...x, institution: e.target.value }
                            : x
                        ),
                      }))
                    }
                    placeholder="School / College / University"
                    className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    type="text"
                    value={edu.period}
                    onChange={(e) =>
                      setCv((prev) => ({
                        ...prev,
                        education: prev.education.map((x) =>
                          x.id === edu.id ? { ...x, period: e.target.value } : x
                        ),
                      }))
                    }
                    placeholder="Year / Period"
                    className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <input
                  type="text"
                  value={edu.details}
                  onChange={(e) =>
                    setCv((prev) => ({
                      ...prev,
                      education: prev.education.map((x) =>
                        x.id === edu.id ? { ...x, details: e.target.value } : x
                      ),
                    }))
                  }
                  placeholder="Subjects or honours (optional)"
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            ))}
          </section>

          {/* Skills & Achievements */}
          <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
            <div>
              <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                6. Skills
              </h3>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                  placeholder="Add skill (e.g. Microsoft Excel, Customer Care)"
                  className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="min-h-[44px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-200 dark:text-slate-900"
                >
                  Add
                </button>
              </div>
              {cv.skills.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {cv.skills.map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() =>
                        setCv((prev) => ({
                          ...prev,
                          skills: prev.skills.filter((s) => s !== skill),
                        }))
                      }
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-800 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      title="Tap to remove"
                    >
                      <span>{skill}</span>
                      <span aria-hidden="true">×</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                7. Achievements
              </h3>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={achievementInput}
                  onChange={(e) => setAchievementInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddAchievement();
                    }
                  }}
                  placeholder="Add award, certificate, or achievement"
                  className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
                <button
                  type="button"
                  onClick={handleAddAchievement}
                  className="min-h-[44px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-200 dark:text-slate-900"
                >
                  Add
                </button>
              </div>
              {cv.achievements.length > 0 && (
                <ul className="mt-2.5 space-y-1.5">
                  {cv.achievements.map((ach, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-800"
                    >
                      <span>{ach}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setCv((prev) => ({
                            ...prev,
                            achievements: prev.achievements.filter(
                              (_, i) => i !== idx
                            ),
                          }))
                        }
                        aria-label="Remove achievement"
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* References */}
          <section className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                8. References
              </h3>
              <button
                type="button"
                onClick={() =>
                  setCv((prev) => ({
                    ...prev,
                    references: [
                      ...prev.references,
                      {
                        id: makeId("ref"),
                        name: "",
                        roleOrCompany: "",
                        contact: "",
                      },
                    ],
                  }))
                }
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-slate-100 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Reference</span>
              </button>
            </div>

            {cv.references.map((ref) => (
              <div
                key={ref.id}
                className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center"
              >
                <input
                  type="text"
                  value={ref.name}
                  onChange={(e) =>
                    setCv((prev) => ({
                      ...prev,
                      references: prev.references.map((x) =>
                        x.id === ref.id ? { ...x, name: e.target.value } : x
                      ),
                    }))
                  }
                  placeholder="Reference Name"
                  className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 sm:col-span-4"
                />
                <input
                  type="text"
                  value={ref.roleOrCompany}
                  onChange={(e) =>
                    setCv((prev) => ({
                      ...prev,
                      references: prev.references.map((x) =>
                        x.id === ref.id
                          ? { ...x, roleOrCompany: e.target.value }
                          : x
                      ),
                    }))
                  }
                  placeholder="Role / Company"
                  className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 sm:col-span-4"
                />
                <div className="flex gap-1.5 sm:col-span-4">
                  <input
                    type="text"
                    value={ref.contact}
                    onChange={(e) =>
                      setCv((prev) => ({
                        ...prev,
                        references: prev.references.map((x) =>
                          x.id === ref.id
                            ? { ...x, contact: e.target.value }
                            : x
                        ),
                      }))
                    }
                    placeholder="Phone or Email"
                    className="min-h-[42px] min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  {cv.references.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setCv((prev) => ({
                          ...prev,
                          references: prev.references.filter(
                            (x) => x.id !== ref.id
                          ),
                        }))
                      }
                      aria-label="Remove reference"
                      className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </section>
        </div>

        {/* Live Preview Column */}
        <div
          className={`space-y-3 lg:col-span-5 ${
            mobileTab === "edit" ? "hidden lg:block" : ""
          }`}
        >
          <div className="lg:sticky lg:top-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Live A4 Preview
              </p>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download PDF</span>
              </button>
            </div>
            {previewCard}
          </div>
        </div>
      </div>
    </div>
  );
}
