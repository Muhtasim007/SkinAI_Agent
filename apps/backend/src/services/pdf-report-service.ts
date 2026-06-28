type PdfColor = [number, number, number];

type Page = {
  commands: string[];
};

const pageWidth = 612;
const pageHeight = 792;
const margin = 42;
const contentWidth = pageWidth - margin * 2;

const colors = {
  slate950: [15, 23, 42] as PdfColor,
  slate700: [51, 65, 85] as PdfColor,
  slate500: [100, 116, 139] as PdfColor,
  slate200: [226, 232, 240] as PdfColor,
  slate50: [248, 250, 252] as PdfColor,
  teal700: [15, 118, 110] as PdfColor,
  teal600: [13, 148, 136] as PdfColor,
  teal50: [240, 253, 250] as PdfColor,
  blue50: [239, 246, 255] as PdfColor,
  amber50: [255, 251, 235] as PdfColor,
  red50: [254, 242, 242] as PdfColor,
  emerald50: [240, 253, 244] as PdfColor,
  white: [255, 255, 255] as PdfColor,
};

export function generateSkinReportPdf(report: any): Uint8Array {
  return renderReport(report, false);
}

export function generateSkinReportDebugPdf(report: any): Uint8Array {
  return renderReport(report, true);
}

function renderReport(report: any, debug: boolean): Uint8Array {
  const r = new PdfReportRenderer(report.reportHash);
  drawReport(r, report, debug);
  return r.toPdf();
}

function drawReport(r: PdfReportRenderer, report: any, debug: boolean) {
  const s = report.skinAnalysisSummary ?? {};
  const triage = report.safetyTriage ?? {};
  const routine = report.routineGuidance ?? {};
  const grounding = report.recommendationGroundingSummary ?? {};
  const profile = grounding.recommendationProfile ?? {};
  const ranking = grounding.rankingMetadata ?? {};
  const upload = report.uploadMetadata ?? {};
  const products = report.selectedProductEvidence ?? [];
  const uncertainty = report.uncertaintyAndExplainability ?? {};
  const privacy = report.privacy ?? {};

  r.letterhead({
    title: "SkinAgent AI",
    subtitle: "Platform-Agnostic Multimodal AI Agent",
    description: "Non-Diagnostic Skincare Decision Support",
    meta: [
      ["Report ID", report.reportId ?? "unknown"],
      ["Generated", formatDate(report.generatedAt)],
      ["Version", report.reportVersion ?? "1.0"],
      ["Report hash", report.reportHash ?? "unknown"],
    ],
  });

  r.title("Non-Diagnostic Skin Analysis and Skincare Recommendation Report");
  r.note(
    "This clinical-style report summarizes model-estimated skin analysis, safety triage, database-grounded product recommendations, and privacy-safe metadata.",
  );

  r.section("User / Session Information");
  r.keyValueGrid([
    ["Account scope", "Current authenticated account"],
    ["Conversation ID", report.conversationId ?? "not linked"],
    ["Message ID", report.messageId ?? "not linked"],
    ["Analysis source", "uploaded facial image"],
  ]);

  r.section("Uploaded Image Metadata");
  r.keyValueGrid([
    ["File name", upload.fileName ?? "not provided"],
    ["File type", upload.mimeType ?? "not provided"],
    ["File size", formatFileSize(upload.fileSize)],
    ["Upload timestamp", formatDate(upload.uploadTimestamp)],
    ["Image stored", "No"],
    ["Raw/base64/object URL/face crop stored", "No"],
    ["Frontend storage status", upload.frontendStorageStatus ?? "unknown"],
  ]);

  const q = report.inputQuality;

  const faceDetected = q?.faceDetected !== undefined ? (q.faceDetected ? "Yes" : "No") : "Not available";
  const singleFace = q?.singleFace !== undefined ? (q.singleFace ? "Yes" : (q.faceCount !== undefined && Number(q.faceCount) > 1 ? "No (Multiple faces)" : "No")) : "Not available";
  const qualityStatus = q?.qualityStatus ? String(q.qualityStatus) : "Not available";
  const qualityScore = q?.qualityScore !== undefined ? `${q.qualityScore}/100` : "Not available";
  const lighting = q?.brightnessScore !== undefined ? (Number(q.brightnessScore) < 45 ? "Too dark" : (Number(q.brightnessScore) > 220 ? "Too bright" : "Acceptable")) : "Not available";
  const blur = q?.blurScore !== undefined ? (Number(q.blurScore) < 40 ? "Blur warning" : "Acceptable") : "Not available";
  const faceSize = q?.faceSizeRatio !== undefined ? (Number(q.faceSizeRatio) < 0.12 ? "Too small" : "Sufficient") : "Not available";
  const centeredness = q?.centerednessScore !== undefined ? (Number(q.centerednessScore) < 60 ? "Off-center" : "Good") : "Not available";
  const warnings = q?.warnings ? (Array.isArray(q.warnings) && q.warnings.length > 0 ? q.warnings.join(", ") : "None") : "Not available";
  const recaptureAdvice = q?.retakeAdvice ? (Array.isArray(q.retakeAdvice) && q.retakeAdvice.length > 0 ? q.retakeAdvice.join(". ") : "Not required") : "Not available";

  const gridItems: [string, unknown][] = [
    ["Face detected", faceDetected],
    ["Single face", singleFace],
    ["Image quality status", qualityStatus],
    ["Quality score", qualityScore],
    ["Lighting", lighting],
    ["Blur/sharpness", blur],
    ["Face size", faceSize],
    ["Centeredness", centeredness],
    ["Warnings", warnings],
    ["Recapture advice", recaptureAdvice],
  ];

  r.section("Image Quality / Input Validity");
  r.keyValueGrid(gridItems);

  r.section("Visual Analysis Summary");
  r.table(
    ["Parameter", "Model-Estimated Value", "Confidence / Count", "Interpretation"],
    [
      ["Skin type", s.skinType ?? "unknown", fmt(s.skinTypeConfidence), "Used for skincare personalization"],
      ["Estimated condition", s.estimatedCondition ?? "unknown", fmt(s.conditionConfidence), "Non-diagnostic image signal"],
      ["Acne severity", s.acneSeverity ?? "not applicable", fmt(s.severityConfidence), "Used for safety triage"],
      ["YOLO lesion count", String(s.yoloCount ?? "not applicable"), "count evidence", "Model-estimated lesion evidence"],
    ],
    [120, 140, 120, 148],
  );

  r.section("Visual Explanation");
  r.infoBox(
    "Grad-CAM visual explanations are session-only Expert View outputs and are not included in the standard PDF. Raw images, heatmaps, overlays, and base64 image data are not stored in the report record.",
    colors.blue50,
  );

  r.section("Facial Mapping");
  r.infoBox(
    "Facial mapping: lesion coordinates are not available from the current API. YOLO count evidence is summarized numerically; the report does not invent lesion locations.",
    colors.blue50,
  );

  r.section("Safety Triage");
  r.safetyBox(triage.level, safetyText(triage));
  r.keyValueGrid([
    ["Safety level", triage.level ?? "unknown"],
    ["Reasons", joinList(triage.reasons)],
    ["Safety rules triggered", joinList(triage.safetyRulesTriggered)],
    ["Consultation-first", triage.consultationFirst ? "yes" : "no"],
  ]);

  r.section("Recommendation Grounding and Safety Verification");
  r.keyValueGrid([
    ["Recommendation mode", grounding.mode ?? "unknown"],
    ["Product source", grounding.productSource ?? "database"],
    ["LLM attempted", stringBool(grounding.llmAttempted)],
    ["LLM used", stringBool(grounding.llmUsed)],
    ["LLM failure reason", grounding.llmFailureReason ?? "none"],
    ["Database used", stringBool(grounding.databaseUsed)],
    ["Candidate product count", String(grounding.candidateProductCount ?? "unknown")],
    ["Hallucination guard", grounding.hallucinationGuard ?? "unknown"],
    ["Safety recommendation guard", grounding.safetyRecommendationGuard ?? "unknown"],
    ["Fallback reason", grounding.fallbackReason ?? "none"],
    ["Recommendation profile", profile.explanation ?? "not available"],
    ["Ranking strategy", ranking.strategy ?? "not available"],
  ]);

  r.section("Recommended Supportive Products");
  if (products.length) {
    r.table(
      ["Product", "Category / Role", "Price", "Why Selected", "Safety Note"],
      products.map((product: any) => [
        `${product.name ?? "Unnamed product"}\n${product.slug ?? product.productId ?? "unknown"}`,
        `${product.category ?? "not categorized"}\n${product.routineRole ?? product.coreRoutineRole ?? "optional"}`,
        `$${Number(product.price ?? 0).toFixed(2)}`,
        product.whySelected ?? product.reasonSelected ?? "Database-backed recommendation.",
        product.safetyNote ?? product.safetyCaution ?? "Patch test first.",
      ]),
      [130, 82, 50, 132, 134],
      56,
    );
  } else {
    r.infoBox(
      "No safety-appropriate database product was available. The system intentionally avoided targeted or active products.",
      colors.amber50,
    );
  }

  // ─── Ingredient Evidence Summary ───
  const evSummary = report.evidenceSummary ?? {};
  const matchedAll = Array.isArray(evSummary.productEvidence)
    ? Array.from(new Set(evSummary.productEvidence.flatMap((pe: any) => pe.matchedIngredients ?? [])))
    : [];
  r.section("Ingredient Evidence Summary");
  r.bullets("Curated Evidence Database Summary", [
    "Evidence records were retrieved from the curated SkinAgent evidence database.",
    `Selected products include evidence notes for: ${matchedAll.join(", ") || "none"}.`,
    "Missing evidence is disclosed where applicable.",
    "This is non-diagnostic skincare information.",
  ]);

  r.section("Suggested Supportive Routine");
  r.bullets("Morning", routine.morning);
  r.bullets("Evening", routine.evening);
  r.bullets("Use with caution", routine.useWithCaution);
  r.bullets("Avoid for now / next steps", routine.suggestedNextSteps);

  r.section("Explainability and Uncertainty");
  r.bullets("Signals used", uncertainty.explanation);
  r.bullets("Uncertainty notes", uncertainty.uncertaintyNotes);
  r.bullets("Model limitations", uncertainty.modelLimitations);
  r.note("Product recommendation is database-grounded. The LLM can only select from validated products, and safety guards are applied after selection.");

  r.section("Privacy and Data Handling");
  r.infoBox(
    "The uploaded image was used only for this analysis session. The system stores privacy-safe metadata and report summaries only. It does not store raw image binary, base64 image data, object URLs, face crops, or local file paths.",
    colors.teal50,
  );
  r.keyValueGrid([
    ["Image stored", privacy.imageStored === false ? "No" : "not stored"],
    ["Stored fields", joinList(privacy.storedFields)],
    ["Forbidden fields excluded", joinList(privacy.forbiddenFieldsExcluded)],
  ]);

  r.section("Non-Diagnostic Disclaimer");
  r.infoBox(
    report.disclaimer ??
      "This report provides non-diagnostic skincare guidance generated by an AI system and does not replace a dermatologist or licensed clinician.",
    colors.red50,
  );

  if (debug) {
    r.section("Developer Details - Debug Appendix");
    r.keyValueGrid([
      ["Routing details", safeJson(s.routing ?? {})],
      ["Visual failure reasons", safeJson(s.visualFailureReasons ?? {})],
      ["Response shape keys", safeJson(s.rawResponseShape ?? {})],
      ["Recently recommended product IDs", joinList(ranking.recentlyRecommendedProductIds)],
      ["Category slots", safeJson(ranking.categorySlots ?? {})],
      ["Candidate IDs before safety", joinList(grounding.candidateProductIdsBeforeSafety)],
      ["Candidate IDs after safety", joinList(grounding.candidateProductIdsAfterSafety)],
    ]);
  } else {
    r.note("Developer details are available in the app and are not printed in the standard report.");
  }
}

class PdfReportRenderer {
  private pages: Page[] = [{ commands: [] }];
  private y = 744;

  constructor(private readonly reportHash?: string) {}

  toPdf() {
    const pageStreams = this.pages.map((page, index) =>
      this.buildPageStream(page.commands, index + 1, this.pages.length),
    );
    return buildPdf(pageStreams);
  }

  letterhead(input: { title: string; subtitle: string; description: string; meta: Array<[string, string]> }) {
    this.ensure(94);
    this.rect(margin, this.y - 62, contentWidth, 70, colors.teal50, colors.slate200);
    this.rect(margin, this.y + 6, contentWidth, 4, colors.teal600);
    this.text(input.title, margin + 16, this.y - 8, 18, "F2", colors.teal700);
    this.text(input.subtitle, margin + 16, this.y - 27, 9, "F2", colors.slate700);
    this.text(input.description, margin + 16, this.y - 42, 9, "F1", colors.slate500);
    let metaY = this.y - 8;
    for (const [label, value] of input.meta) {
      this.text(`${label}: ${short(value, 34)}`, margin + 320, metaY, 8, "F1", colors.slate700, 190);
      metaY -= 13;
    }
    this.y -= 88;
  }

  title(text: string) {
    this.ensure(42);
    this.text(text, margin, this.y, 17, "F2", colors.slate950, contentWidth);
    this.y -= 26;
  }

  section(text: string) {
    this.ensure(38);
    this.y -= 6;
    this.text(text, margin, this.y, 12, "F2", colors.teal700);
    this.line(margin, this.y - 6, pageWidth - margin, this.y - 6, colors.slate200);
    this.y -= 22;
  }

  note(text: string) {
    this.textWrapped(text, margin, contentWidth, 9, "F1", colors.slate700);
    this.y -= 7;
  }

  infoBox(text: string, fill: PdfColor) {
    const lines = wrapText(text, 92);
    const height = Math.max(34, lines.length * 11 + 18);
    this.ensure(height + 8);
    this.rect(margin, this.y - height + 6, contentWidth, height, fill, colors.slate200);
    let lineY = this.y - 10;
    for (const item of lines) {
      this.text(item, margin + 12, lineY, 8.5, "F1", colors.slate700, contentWidth - 24);
      lineY -= 11;
    }
    this.y -= height + 8;
  }

  safetyBox(level: unknown, text: string) {
    const fill =
      level === "HIGH_RISK"
        ? colors.red50
        : level === "MODERATE_RISK"
          ? colors.amber50
          : level === "LOW_RISK"
            ? colors.emerald50
            : colors.slate50;
    this.infoBox(text, fill);
  }

  keyValueGrid(rows: Array<[string, unknown]>) {
    const colWidth = (contentWidth - 10) / 2;
    for (let index = 0; index < rows.length; index += 2) {
      const left = rows[index];
      const right = rows[index + 1];
      const lineCount = Math.max(
        this.kvValueLines(left?.[1] ?? "", colWidth).length,
        right ? this.kvValueLines(right[1], colWidth).length : 1,
      );
      const height = Math.max(34, 24 + lineCount * 10);
      this.ensure(height + 6);
      this.kvCell(margin, this.y, colWidth, height, left?.[0] ?? "", left?.[1] ?? "");
      if (right) this.kvCell(margin + colWidth + 10, this.y, colWidth, height, right[0], right[1]);
      this.y -= height + 6;
    }
    this.y -= 4;
  }

  table(headers: string[], rows: unknown[][], widths: number[], rowHeight = 44) {
    const headerHeight = 24;
    this.ensure(headerHeight + rowHeight + 12);
    this.rect(margin, this.y - headerHeight + 5, contentWidth, headerHeight, colors.teal50, colors.slate200);
    let x = margin;
    for (let i = 0; i < headers.length; i += 1) {
      this.text(headers[i] ?? "", x + 5, this.y - 10, 7.5, "F2", colors.teal700, widths[i] - 10);
      x += widths[i];
    }
    this.y -= headerHeight;

    for (const row of rows) {
      this.ensure(rowHeight + 8);
      this.rect(margin, this.y - rowHeight + 5, contentWidth, rowHeight, colors.white, colors.slate200);
      let cellX = margin;
      for (let i = 0; i < widths.length; i += 1) {
        const text = String(row[i] ?? "");
        this.textCell(text, cellX + 5, this.y - 9, widths[i] - 10, rowHeight - 8);
        cellX += widths[i];
      }
      this.y -= rowHeight;
    }
    this.y -= 8;
  }

  bullets(title: string, value: unknown) {
    this.ensure(28);
    this.text(title, margin, this.y, 9.5, "F2", colors.slate950);
    this.y -= 13;
    const items = Array.isArray(value) && value.length ? value.map(String) : ["none"];
    for (const item of items) {
      this.textWrapped(`- ${item}`, margin + 8, contentWidth - 8, 8.5, "F1", colors.slate700);
    }
    this.y -= 5;
  }

  private kvCell(x: number, y: number, width: number, height: number, label: string, value: unknown) {
    this.rect(x, y - height + 2, width, height, colors.white, colors.slate200);
    this.text(label, x + 8, y - 10, 7.5, "F2", colors.slate500, width - 16);
    let lineY = y - 23;
    for (const line of this.kvValueLines(value, width)) {
      this.text(line, x + 8, lineY, 8.2, "F1", colors.slate950, width - 16);
      lineY -= 10;
    }
  }

  private kvValueLines(value: unknown, width: number) {
    return wrapText(String(value ?? "unknown"), Math.max(20, Math.floor((width - 16) / 4.4))).slice(0, 5);
  }

  private textCell(text: string, x: number, y: number, width: number, height: number) {
    const lines = wrapText(text, Math.max(10, Math.floor(width / 4.7))).slice(0, Math.max(1, Math.floor(height / 9)));
    let cy = y;
    for (const line of lines) {
      this.text(line, x, cy, 7.3, "F1", colors.slate700, width);
      cy -= 9;
    }
  }

  private textWrapped(text: string, x: number, width: number, size: number, font: "F1" | "F2", color: PdfColor) {
    const lines = wrapText(text, Math.max(24, Math.floor(width / (size * 0.52))));
    this.ensure(lines.length * (size + 3) + 6);
    for (const item of lines) {
      this.text(item, x, this.y, size, font, color, width);
      this.y -= size + 3;
    }
  }

  private ensure(height: number) {
    if (this.y - height > 58) return;
    this.pages.push({ commands: [] });
    this.y = 744;
  }

  private current() {
    return this.pages[this.pages.length - 1].commands;
  }

  private text(text: string, x: number, y: number, size: number, font: "F1" | "F2", color: PdfColor, _width?: number) {
    this.current().push(`${rgb(color)} rg`);
    this.current().push("BT");
    this.current().push(`/${font} ${size} Tf`);
    this.current().push(`1 0 0 1 ${x} ${y} Tm`);
    this.current().push(`(${escapePdfText(short(text, 160))}) Tj`);
    this.current().push("ET");
  }

  private rect(x: number, y: number, width: number, height: number, fill: PdfColor, stroke?: PdfColor) {
    this.current().push("q");
    this.current().push(`${rgb(fill)} rg`);
    this.current().push(`${x} ${y} ${width} ${height} re f`);
    if (stroke) {
      this.current().push(`${rgb(stroke)} RG`);
      this.current().push(`${x} ${y} ${width} ${height} re S`);
    }
    this.current().push("Q");
  }

  private line(x1: number, y1: number, x2: number, y2: number, color: PdfColor) {
    this.current().push("q");
    this.current().push(`${rgb(color)} RG`);
    this.current().push(`${x1} ${y1} m ${x2} ${y2} l S`);
    this.current().push("Q");
  }

  private buildPageStream(commands: string[], pageNumber: number, pageCount: number) {
    const footer = [
      `${rgb(colors.slate500)} rg`,
      "BT",
      "/F1 8 Tf",
      `1 0 0 1 ${margin} 28 Tm`,
      `(${escapePdfText(`Generated by SkinAgent AI | Report hash: ${this.reportHash ?? "unknown"} | Page ${pageNumber} of ${pageCount}`)}) Tj`,
      "ET",
    ];
    return [...commands, ...footer].join("\n");
  }
}

function buildPdf(pageStreams: string[]): Uint8Array {
  const pageIds = pageStreams.map((_, index) => 5 + index * 2);
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageStreams.length} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
  ];

  pageStreams.forEach((stream, index) => {
    const pageId = 5 + index * 2;
    const contentId = pageId + 1;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
    objects.push(`<< /Length ${byteLength(stream)} >>\nstream\n${stream}\nendstream`);
  });

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((obj, index) => {
    offsets.push(byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xrefOffset = byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (const offset of offsets.slice(1)) {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return new TextEncoder().encode(pdf);
}

function safetyText(triage: any) {
  if (triage.level === "HIGH_RISK") {
    return "The image-based analysis suggests a high-risk acne-severity pattern. The system applies consultation-first guidance and limits product suggestions to gentle supportive skincare only.";
  }
  if (triage.level === "UNCERTAIN") {
    return "The visual result is incomplete or uncertain. The system applies conservative cleanser, moisturizer, and sunscreen guidance only.";
  }
  if (triage.level === "MODERATE_RISK") {
    return "The image-based analysis suggests a mild/moderate acne-support routine. Product suggestions remain conservative and non-diagnostic.";
  }
  return "The image-based result is treated as lower risk only when the condition is parsed and stable. Product suggestions remain non-diagnostic.";
}

function wrapText(text: string, maxChars: number) {
  const words = String(text ?? "").replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (!line) {
      line = word;
      continue;
    }
    if ((line + " " + word).length > maxChars) {
      lines.push(line);
      line = word;
    } else {
      line += " " + word;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

function rgb(color: PdfColor) {
  return color.map((value) => (value / 255).toFixed(4)).join(" ");
}

function escapePdfText(text: string) {
  return text.replace(/[\\()]/g, "\\$&").replace(/[^\x20-\x7E]/g, "?");
}

function byteLength(text: string) {
  return new TextEncoder().encode(text).length;
}

function fmt(value: unknown) {
  return typeof value === "number" ? `${Math.round(value * 100)}%` : "unknown";
}

function stringBool(value: unknown) {
  return typeof value === "boolean" ? (value ? "Yes" : "No") : "unknown";
}

function formatDate(value: unknown) {
  const date = value ? new Date(value as any) : new Date();
  return Number.isNaN(date.getTime()) ? "unknown" : date.toISOString();
}

function formatFileSize(value: unknown) {
  if (typeof value !== "number") return "not provided";
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function joinList(value: unknown) {
  return Array.isArray(value) && value.length ? value.map(String).join(", ") : "none";
}

function safeJson(value: unknown) {
  try {
    return JSON.stringify(value ?? {});
  } catch {
    return "{}";
  }
}

function short(value: unknown, max: number) {
  const text = String(value ?? "");
  return text.length > max ? `${text.slice(0, Math.max(0, max - 3))}...` : text;
}
