import { jsPDF } from "jspdf";
import { CV_COLOR_THEMES } from "../constants/cvThemes";
import type { CvData } from "../types/assistant";

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function exportCvToPdf(cv: CvData): void {
  const theme =
    CV_COLOR_THEMES.find((t) => t.id === cv.colorId) ?? CV_COLOR_THEMES[0];
  const [pr, pg, pb] = hexToRgb(theme.primary);
  const [sr, sg, sb] = hexToRgb(theme.softBg);

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 18;
    }
  };

  const writeWrapped = (
    text: string,
    x: number,
    maxWidth: number,
    fontSize: number,
    lineHeight: number,
    color: [number, number, number] = [51, 65, 85],
    bold = false
  ) => {
    if (!text.trim()) return;
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text.trim(), maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(lineHeight + 1);
      doc.text(line, x, y);
      y += lineHeight;
    }
  };

  const writeSectionTitle = (title: string, x = margin, width = contentWidth) => {
    ensureSpace(12);
    y += 3;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(pr, pg, pb);
    doc.text(title.toUpperCase(), x, y);
    y += 2;
    doc.setDrawColor(pr, pg, pb);
    doc.setLineWidth(cv.templateId === "minimal" ? 0.25 : 0.45);
    doc.line(x, y, x + width, y);
    y += 5;
  };

  const fullName = cv.fullName.trim() || "Curriculum Vitae";
  const jobTitle = cv.jobTitle.trim();
  const contactParts = [
    cv.email.trim(),
    cv.phone.trim(),
    cv.location.trim(),
    cv.website.trim(),
  ].filter(Boolean);

  if (cv.templateId === "masthead") {
    const headerHeight = jobTitle ? 36 : 30;
    doc.setFillColor(pr, pg, pb);
    doc.rect(0, 0, pageWidth, headerHeight, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(255, 255, 255);
    doc.text(fullName, margin, 14);

    if (jobTitle) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11.5);
      doc.setTextColor(226, 232, 240);
      doc.text(jobTitle, margin, 21.5);
    }

    if (contactParts.length > 0) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.8);
      doc.setTextColor(241, 245, 249);
      const contactLine = doc.splitTextToSize(
        contactParts.join("  |  "),
        contentWidth
      ) as string[];
      doc.text(contactLine[0] ?? "", margin, jobTitle ? 29.5 : 23);
    }
    y = headerHeight + 10;
  } else if (cv.templateId === "sidebar") {
    const sidebarWidth = 64;
    const mainX = sidebarWidth + 8;
    const mainWidth = pageWidth - mainX - margin;

    // Sidebar fill
    doc.setFillColor(sr, sg, sb);
    doc.rect(0, 0, sidebarWidth, pageHeight, "F");
    if (theme.id === "white") {
      doc.setDrawColor(226, 232, 240);
      doc.line(sidebarWidth, 0, sidebarWidth, pageHeight);
    }

    let sy = 18;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.setTextColor(pr, pg, pb);
    const sideNameLines = doc.splitTextToSize(
      fullName,
      sidebarWidth - 14
    ) as string[];
    for (const line of sideNameLines) {
      doc.text(line, 8, sy);
      sy += 6.5;
    }

    if (jobTitle) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(51, 65, 85);
      const roleLines = doc.splitTextToSize(
        jobTitle,
        sidebarWidth - 14
      ) as string[];
      for (const line of roleLines) {
        doc.text(line, 8, sy);
        sy += 4.5;
      }
    }

    sy += 4;
    if (contactParts.length > 0) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(pr, pg, pb);
      doc.text("CONTACT", 8, sy);
      sy += 4.5;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      for (const item of contactParts) {
        const lines = doc.splitTextToSize(item, sidebarWidth - 14) as string[];
        for (const l of lines) {
          doc.text(l, 8, sy);
          sy += 4.2;
        }
      }
      sy += 4;
    }

    if (cv.skills.length > 0) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(pr, pg, pb);
      doc.text("SKILLS", 8, sy);
      sy += 4.5;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      for (const skill of cv.skills) {
        const lines = doc.splitTextToSize(
          `• ${skill}`,
          sidebarWidth - 14
        ) as string[];
        for (const l of lines) {
          if (sy < pageHeight - 14) {
            doc.text(l, 8, sy);
            sy += 4.2;
          }
        }
      }
      sy += 4;
    }

    if (cv.achievements.length > 0) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(pr, pg, pb);
      doc.text("ACHIEVEMENTS", 8, sy);
      sy += 4.5;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      for (const ach of cv.achievements) {
        const lines = doc.splitTextToSize(
          `• ${ach}`,
          sidebarWidth - 14
        ) as string[];
        for (const l of lines) {
          if (sy < pageHeight - 14) {
            doc.text(l, 8, sy);
            sy += 4.2;
          }
        }
      }
    }

    // Main column
    y = 18;
    if (cv.summary.trim()) {
      writeSectionTitle("Personal Profile", mainX, mainWidth);
      writeWrapped(cv.summary, mainX, mainWidth, 9.5, 4.6);
    }

    const validExp = cv.experience.filter((e) => e.role || e.company);
    if (validExp.length > 0) {
      writeSectionTitle("Work Experience", mainX, mainWidth);
      for (const exp of validExp) {
        writeWrapped(
          [exp.role, exp.company].filter(Boolean).join(" — "),
          mainX,
          mainWidth,
          10,
          4.6,
          [15, 23, 42],
          true
        );
        if (exp.period.trim()) {
          writeWrapped(
            exp.period,
            mainX,
            mainWidth,
            8.5,
            4,
            [100, 116, 139]
          );
        }
        if (exp.details.trim()) {
          writeWrapped(exp.details, mainX, mainWidth, 9.2, 4.5);
        }
        y += 2;
      }
    }

    const validEdu = cv.education.filter(
      (e) => e.qualification || e.institution
    );
    if (validEdu.length > 0) {
      writeSectionTitle("Education", mainX, mainWidth);
      for (const edu of validEdu) {
        writeWrapped(
          [edu.qualification, edu.institution].filter(Boolean).join(" — "),
          mainX,
          mainWidth,
          10,
          4.6,
          [15, 23, 42],
          true
        );
        if (edu.period.trim()) {
          writeWrapped(
            edu.period,
            mainX,
            mainWidth,
            8.5,
            4,
            [100, 116, 139]
          );
        }
        if (edu.details.trim()) {
          writeWrapped(edu.details, mainX, mainWidth, 9.2, 4.5);
        }
        y += 2;
      }
    }

    const validRefs = cv.references.filter(
      (r) => r.name || r.roleOrCompany || r.contact
    );
    if (validRefs.length > 0) {
      writeSectionTitle("References", mainX, mainWidth);
      for (const ref of validRefs) {
        writeWrapped(
          [ref.name, ref.roleOrCompany, ref.contact].filter(Boolean).join(" · "),
          mainX,
          mainWidth,
          9.2,
          4.5
        );
      }
    }

    const safeFileName =
      fullName.toLowerCase().replace(/[^a-z0-9]+/g, "_") || "cv";
    doc.save(`${safeFileName}_cv.pdf`);
    return;
  } else {
    // Executive Classic or Minimalist Editorial
    if (cv.templateId === "executive") {
      doc.setFillColor(pr, pg, pb);
      doc.rect(0, 0, pageWidth, 4, "F");
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(15, 23, 42);
    doc.text(fullName, margin, y);
    y += 7;

    if (jobTitle) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(pr, pg, pb);
      doc.text(jobTitle, margin, y);
      y += 5.5;
    }

    if (contactParts.length > 0) {
      writeWrapped(
        contactParts.join("  ·  "),
        margin,
        contentWidth,
        9,
        4.3,
        [71, 85, 105]
      );
      y += 2;
    }
  }

  // Body for Executive / Minimal / Masthead
  if (cv.summary.trim()) {
    writeSectionTitle("Personal Profile");
    writeWrapped(cv.summary, margin, contentWidth, 9.8, 4.8);
  }

  const validExp = cv.experience.filter((e) => e.role || e.company);
  if (validExp.length > 0) {
    writeSectionTitle("Work Experience");
    for (const exp of validExp) {
      writeWrapped(
        [exp.role, exp.company].filter(Boolean).join(" — "),
        margin,
        contentWidth,
        10.2,
        4.8,
        [15, 23, 42],
        true
      );
      if (exp.period.trim()) {
        writeWrapped(
          exp.period,
          margin,
          contentWidth,
          8.8,
          4.2,
          [100, 116, 139]
        );
      }
      if (exp.details.trim()) {
        writeWrapped(exp.details, margin, contentWidth, 9.5, 4.7);
      }
      y += 2;
    }
  }

  const validEdu = cv.education.filter(
    (e) => e.qualification || e.institution
  );
  if (validEdu.length > 0) {
    writeSectionTitle("Education");
    for (const edu of validEdu) {
      writeWrapped(
        [edu.qualification, edu.institution].filter(Boolean).join(" — "),
        margin,
        contentWidth,
        10.2,
        4.8,
        [15, 23, 42],
        true
      );
      if (edu.period.trim()) {
        writeWrapped(
          edu.period,
          margin,
          contentWidth,
          8.8,
          4.2,
          [100, 116, 139]
        );
      }
      if (edu.details.trim()) {
        writeWrapped(edu.details, margin, contentWidth, 9.5, 4.7);
      }
      y += 2;
    }
  }

  if (cv.skills.length > 0) {
    writeSectionTitle("Skills");
    writeWrapped(cv.skills.join("  ·  "), margin, contentWidth, 9.5, 4.8);
  }

  if (cv.achievements.length > 0) {
    writeSectionTitle("Achievements");
    for (const ach of cv.achievements) {
      writeWrapped(`• ${ach}`, margin, contentWidth, 9.5, 4.8);
    }
  }

  const validRefs = cv.references.filter(
    (r) => r.name || r.roleOrCompany || r.contact
  );
  if (validRefs.length > 0) {
    writeSectionTitle("References");
    for (const ref of validRefs) {
      writeWrapped(
        [ref.name, ref.roleOrCompany, ref.contact].filter(Boolean).join(" · "),
        margin,
        contentWidth,
        9.5,
        4.8
      );
    }
  }

  const safeFileName =
    fullName.toLowerCase().replace(/[^a-z0-9]+/g, "_") || "cv";
  doc.save(`${safeFileName}_cv.pdf`);
}
