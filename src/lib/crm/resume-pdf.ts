import type { ResumeData } from "./resume-schema";

const PAGE = { width: 612, height: 792, margin: 48 };
const WIDTH = PAGE.width - PAGE.margin * 2;
const DARK = 20;
const GRAY = 95;

/**
 * Genera y descarga la hoja de vida como PDF de texto (carta, una columna),
 * el formato que leen los sistemas de selección. Solo se llama desde el navegador.
 */
export async function downloadResumePdf(data: ResumeData): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  let y = PAGE.margin;

  const room = (height: number) => {
    if (y + height > PAGE.height - PAGE.margin) {
      doc.addPage();
      y = PAGE.margin;
    }
  };
  const style = (size: number, bold = false, gray = DARK) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(gray);
  };
  /** Párrafo con salto de línea automático. */
  const paragraph = (text: string, size = 10, indent = 0, gray = DARK) => {
    style(size, false, gray);
    for (const line of doc.splitTextToSize(text, WIDTH - indent) as string[]) {
      room(size * 1.4);
      doc.text(line, PAGE.margin + indent, y + size);
      y += size * 1.4;
    }
  };
  /** Texto a la izquierda (parte en negrita) y fecha a la derecha, en una línea. */
  const row = (bold: string, rest: string, right: string) => {
    room(15);
    style(10, true);
    doc.text(bold, PAGE.margin, y + 10);
    const offset = doc.getTextWidth(bold);
    style(10, false, 60);
    if (rest) doc.text(rest, PAGE.margin + offset, y + 10);
    if (right) {
      style(9, false, GRAY);
      doc.text(right, PAGE.width - PAGE.margin, y + 10, { align: "right" });
    }
    y += 14;
  };
  const section = (title: string) => {
    y += 10;
    room(40);
    style(9, true);
    doc.text(title.toUpperCase(), PAGE.margin, y + 9, { charSpace: 1.2 });
    y += 13;
    doc.setDrawColor(150);
    doc.setLineWidth(0.6);
    doc.line(PAGE.margin, y, PAGE.width - PAGE.margin, y);
    y += 5;
  };
  const bullets = (items: string[]) => {
    for (const item of items) {
      style(10);
      const lines = doc.splitTextToSize(item, WIDTH - 14) as string[];
      room(14);
      doc.text("•", PAGE.margin + 3, y + 10);
      for (const line of lines) {
        room(14);
        doc.text(line, PAGE.margin + 14, y + 10);
        y += 14;
      }
    }
  };
  const dates = (start: string, end: string) => [start, end].filter(Boolean).join(" – ");

  const { basics } = data;
  style(20, true, 10);
  doc.text(basics.name, PAGE.width / 2, y + 20, { align: "center" });
  y += 28;
  if (basics.label) {
    style(11, false, 60);
    doc.text(basics.label, PAGE.width / 2, y + 11, { align: "center" });
    y += 17;
  }
  const contact = [basics.location, basics.email, basics.phone, basics.website, basics.linkedin, basics.github]
    .filter(Boolean)
    .join("  ·  ");
  if (contact) {
    style(9, false, GRAY);
    for (const line of doc.splitTextToSize(contact, WIDTH) as string[]) {
      doc.text(line, PAGE.width / 2, y + 9, { align: "center" });
      y += 12.5;
    }
  }

  if (basics.summary) {
    section("Summary");
    paragraph(basics.summary);
  }

  if (data.skills.length > 0) {
    section("Skills");
    for (const group of data.skills) paragraph(`${group.name}: ${group.keywords.join(", ")}`);
  }

  if (data.work.length > 0) {
    section("Experience");
    data.work.forEach((job, index) => {
      if (index > 0) y += 6;
      room(45);
      row(job.position, job.company ? ` · ${job.company}` : "", dates(job.start, job.end));
      if (job.location) paragraph(job.location, 9, 0, GRAY);
      bullets(job.highlights);
    });
  }

  if (data.projects.length > 0) {
    section("Projects");
    data.projects.forEach((project, index) => {
      if (index > 0) y += 6;
      row(project.name, project.url ? ` · ${project.url}` : "", "");
      if (project.description) paragraph(project.description);
      bullets(project.highlights);
      if (project.stack.length > 0) paragraph(project.stack.join(", "), 9, 0, GRAY);
    });
  }

  if (data.education.length > 0) {
    section("Education");
    for (const item of data.education) {
      row(item.institution, item.area ? ` · ${item.area}` : "", dates(item.start, item.end));
    }
  }

  if (data.languages.length > 0) {
    section("Languages");
    paragraph(
      data.languages.map((item) => (item.fluency ? `${item.language} (${item.fluency})` : item.language)).join(", "),
    );
  }

  doc.setProperties({ title: `${basics.name} · ${basics.label || "Resume"}`, author: basics.name });
  doc.save(`${basics.name.trim().replace(/\s+/g, "-")}-CV.pdf`);
}
