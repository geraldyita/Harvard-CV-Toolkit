#!/usr/bin/env node
/**
 * cv-builder.js — Deterministic Harvard CV builder
 *
 * Usage:
 *   node cv-builder.js <path-to-cv-data.json> [output.docx]
 *
 * Reads a structured JSON file and produces a Harvard-format .docx.
 * The FORMAT is fixed in this file and never changes — the AI model only
 * fills in the JSON content. This guarantees identical formatting every time,
 * regardless of which model (or person) wrote the JSON.
 *
 * Requires: npm install docx
 */

const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, BorderStyle, AlignmentType, ShadingType, ExternalHyperlink,
} = require('docx');
const fs = require('fs');
const path = require('path');

// ---------------------------------------------------------------------------
// Fixed format constants (the "mold" — never edited by the model)
// ---------------------------------------------------------------------------
const border = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
const outerBorders = { top: border, bottom: border, left: border, right: border };
const noBorders = {
  top: { style: BorderStyle.NIL }, bottom: { style: BorderStyle.NIL },
  left: { style: BorderStyle.NIL }, right: { style: BorderStyle.NIL },
};

// ---------------------------------------------------------------------------
// Reusable builders
// ---------------------------------------------------------------------------
function sectionHeader(text) {
  return new Paragraph({
    children: [new TextRun({ text, bold: true, size: 22 })],
    spacing: { before: 240, after: 120 },
  });
}

function bullet(text) {
  return new Paragraph({
    children: [new TextRun({ text: `- ${text}` })],
    spacing: { after: 120 },
    alignment: AlignmentType.BOTH,
  });
}

function projectBullet(title, description) {
  return new Paragraph({
    children: [
      new TextRun({ text: `- ${title}:`, bold: true }),
      new TextRun({ text: ` ${description}` }),
    ],
    spacing: { after: 120 },
    alignment: AlignmentType.BOTH,
  });
}

function boldItalicLine(text, spacingAfter = 60) {
  return new Paragraph({
    children: [new TextRun({ text, bold: true, italics: true })],
    spacing: { after: spacingAfter },
  });
}

function italicUnderlineLine(text, spacingAfter = 120) {
  return new Paragraph({
    children: [new TextRun({ text, italics: true, underline: {} })],
    spacing: { after: spacingAfter },
  });
}

function boldLine(text, spacingAfter = 60) {
  return new Paragraph({
    children: [new TextRun({ text, bold: true })],
    spacing: { after: spacingAfter },
  });
}

function plainLine(text, spacingAfter = 180) {
  return new Paragraph({
    children: [new TextRun({ text })],
    spacing: { after: spacingAfter },
  });
}

function skillCell(text, width) {
  return new TableCell({
    borders: noBorders,
    shading: { type: ShadingType.NIL },
    width: { size: width, type: WidthType.DXA },
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    children: [new Paragraph({ children: [new TextRun({ text, size: 20 })] })],
  });
}

// ---------------------------------------------------------------------------
// Section assemblers (each returns an array of doc children)
// ---------------------------------------------------------------------------
function buildHeader(data) {
  const out = [];

  // Name (Title Case, bold, never ALL CAPS — the model is responsible for casing)
  out.push(new Paragraph({
    children: [new TextRun({ text: data.name, bold: true, size: 22 })],
    spacing: { after: 120 },
  }));

  // Contact line
  const c = data.contact || {};
  const children = [];
  let lead = '';
  if (c.phone) lead += `Tel: ${c.phone}`;
  if (c.email) lead += `${lead ? ' | ' : ''}e-mail: ${c.email}`;

  const hasLinkedin = c.linkedin && c.linkedin.url;
  const hasGithub = c.github && c.github.url;

  // Append the first profile's label onto the lead run so the run structure
  // matches the established CVs exactly (lead + label, then hyperlink).
  if (hasLinkedin) {
    lead += `${lead ? ' | ' : ''}LinkedIn: `;
    children.push(new TextRun({ text: lead }));
    children.push(new ExternalHyperlink({
      children: [new TextRun({ text: c.linkedin.text || 'LinkedIn Profile', style: 'Hyperlink', underline: {} })],
      link: c.linkedin.url,
    }));
    if (hasGithub) {
      children.push(new TextRun({ text: ' | GitHub: ' }));
      children.push(new ExternalHyperlink({
        children: [new TextRun({ text: c.github.text || 'GitHub', style: 'Hyperlink', underline: {} })],
        link: c.github.url,
      }));
    }
  } else if (hasGithub) {
    lead += `${lead ? ' | ' : ''}GitHub: `;
    children.push(new TextRun({ text: lead }));
    children.push(new ExternalHyperlink({
      children: [new TextRun({ text: c.github.text || 'GitHub', style: 'Hyperlink', underline: {} })],
      link: c.github.url,
    }));
  } else if (lead) {
    children.push(new TextRun({ text: lead }));
  }

  out.push(new Paragraph({ children, spacing: { after: 240 } }));
  return out;
}

function buildLanguages(data) {
  if (!data.languages || !data.languages.length) return [];
  const out = [sectionHeader('LANGUAGES')];

  // Lay out languages 2-per-row. First cell of each row uses the visible
  // outer border (matches the established Harvard spec).
  const rows = [];
  for (let i = 0; i < data.languages.length; i += 2) {
    const left = data.languages[i];
    const right = data.languages[i + 1];

    const cells = [
      new TableCell({
        borders: outerBorders,
        shading: { type: ShadingType.NIL },
        width: { size: 4680, type: WidthType.DXA },
        margins: { top: 80, bottom: 80, left: 120, right: 120 },
        children: [new Paragraph({ children: [new TextRun(`- ${left.lang} | ${left.level}`)] })],
      }),
    ];

    if (right) {
      cells.push(new TableCell({
        borders: noBorders,
        shading: { type: ShadingType.NIL },
        width: { size: 4680, type: WidthType.DXA },
        margins: { top: 80, bottom: 80, left: 120, right: 120 },
        children: [new Paragraph({ children: [new TextRun(`- ${right.lang} | ${right.level}`)] })],
      }));
    } else {
      // Single trailing language spans both columns
      cells[0] = new TableCell({
        borders: outerBorders,
        shading: { type: ShadingType.NIL },
        width: { size: 9360, type: WidthType.DXA },
        columnSpan: 2,
        margins: { top: 80, bottom: 80, left: 120, right: 120 },
        children: [new Paragraph({ children: [new TextRun(`- ${left.lang} | ${left.level}`)] })],
      });
    }

    rows.push(new TableRow({ children: cells }));
  }

  out.push(new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: [4680, 4680],
    rows,
  }));
  return out;
}

function buildEducation(data) {
  if (!data.education || !data.education.length) return [];
  const out = [sectionHeader('EDUCATION')];
  data.education.forEach((e) => {
    if (e.degree) out.push(boldLine(e.degree));
    if (e.institution) out.push(boldLine(e.institution));
    if (e.relevant) out.push(plainLine(e.relevant));
  });
  return out;
}

function buildCompetencies(data) {
  if (!data.competencies || !data.competencies.length) return [];
  const out = [sectionHeader('CORE TECHNICAL COMPETENCIES')];

  const colWidths = [3120, 3120, 4020];
  const items = data.competencies;
  const rows = [];
  for (let i = 0; i < items.length; i += 3) {
    const cells = [];
    for (let j = 0; j < 3; j += 1) {
      const text = items[i + j];
      if (text === undefined) {
        cells.push(skillCell('', colWidths[j])); // keep grid aligned
      } else {
        cells.push(skillCell(text, colWidths[j]));
      }
    }
    rows.push(new TableRow({ children: cells }));
  }

  out.push(new Table({
    width: { size: 10260, type: WidthType.DXA },
    columnWidths: colWidths,
    rows,
  }));
  return out;
}

function buildExperience(data) {
  if (!data.experience || !data.experience.length) return [];
  const out = [sectionHeader('WORK EXPERIENCE')];
  data.experience.forEach((job) => {
    if (job.company) out.push(boldItalicLine(job.company));
    // Job title line is always after=60 (matches the established Harvard spec),
    // whether or not a sub-context line follows.
    if (job.title) out.push(boldItalicLine(job.title));
    if (job.subcontext) out.push(italicUnderlineLine(job.subcontext));
    (job.bullets || []).forEach((b) => out.push(bullet(b)));
  });
  return out;
}

function buildProjects(data) {
  if (!data.projects || !data.projects.length) return [];
  const out = [sectionHeader('KEY ANALYTICS PROJECTS')];
  data.projects.forEach((p) => out.push(projectBullet(p.title, p.description)));
  return out;
}

function buildPublications(data) {
  if (!data.publications || !data.publications.length) return [];
  const out = [sectionHeader('PUBLICATIONS')];
  data.publications.forEach((p) => out.push(new Paragraph({
    children: [new TextRun(`- ${p}`)],
    spacing: { after: 120 },
  })));
  return out;
}

function buildDevelopment(data) {
  if (!data.development || !data.development.length) return [];
  const out = [sectionHeader('PROFESSIONAL DEVELOPMENT')];
  data.development.forEach((d) => out.push(new Paragraph({
    children: [new TextRun(`- ${d}`)],
    spacing: { after: 120 },
  })));
  return out;
}

// ---------------------------------------------------------------------------
// Document assembly
// ---------------------------------------------------------------------------
function buildDocument(data) {
  const children = [
    ...buildHeader(data),
    ...buildLanguages(data),
    ...buildEducation(data),
    ...buildCompetencies(data),
    ...buildExperience(data),
    ...buildProjects(data),
    ...buildPublications(data),
    ...buildDevelopment(data),
  ];

  return new Document({
    styles: { default: { document: { run: { font: 'Calibri', size: 22 } } } },
    sections: [{
      properties: {
        page: {
          size: { width: 12240, height: 15840 },
          margin: { top: 360, right: 1440, bottom: 1440, left: 1440 },
        },
      },
      children,
    }],
  });
}

// ---------------------------------------------------------------------------
// Minimal validation of required fields
// ---------------------------------------------------------------------------
function validate(data) {
  const errors = [];
  if (!data.name) errors.push('Missing "name".');
  if (!data.contact || (!data.contact.email && !data.contact.phone)) {
    errors.push('Missing "contact.email" or "contact.phone".');
  }
  if (!data.experience || !data.experience.length) {
    errors.push('Missing "experience" (at least one entry recommended).');
  }
  if (data.competencies && data.competencies.length > 15) {
    errors.push(`"competencies" has ${data.competencies.length} items; max 15 (3 cols x 5 rows).`);
  }
  return errors;
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------
function deriveOutputName(data, jsonPath) {
  if (data.name) {
    const safe = data.name
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // strip accents
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/\s+/g, '_');
    return `${safe}_Resume.docx`;
  }
  return `${path.basename(jsonPath, path.extname(jsonPath))}.docx`;
}

function main() {
  const args = process.argv.slice(2);
  if (!args.length) {
    console.error('Usage: node cv-builder.js <cv-data.json> [output.docx]');
    process.exit(1);
  }

  const jsonPath = args[0];
  if (!fs.existsSync(jsonPath)) {
    console.error(`Error: file not found: ${jsonPath}`);
    process.exit(1);
  }

  let data;
  try {
    data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  } catch (err) {
    console.error(`Error: invalid JSON in ${jsonPath}\n  ${err.message}`);
    process.exit(1);
  }

  const errors = validate(data);
  if (errors.length) {
    console.error('Validation errors:');
    errors.forEach((e) => console.error(`  - ${e}`));
    process.exit(1);
  }

  const outPath = args[1] || path.join(path.dirname(jsonPath), deriveOutputName(data, jsonPath));
  const doc = buildDocument(data);

  Packer.toBuffer(doc).then((buffer) => {
    fs.writeFileSync(outPath, buffer);
    console.log(`CV created: ${outPath}`);
  }).catch((err) => {
    console.error(`Error generating document: ${err.message}`);
    process.exit(1);
  });
}

main();
