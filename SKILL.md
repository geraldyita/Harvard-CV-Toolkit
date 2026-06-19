---
name: harvard-cv-formatter
description: "Transform any resume/CV into Harvard Business School format optimized for data analytics, analytics engineering, and data roles. Trigger when the user uploads a CV, mentions 'Harvard format', 'data CV', 'optimize my resume', or wants to improve a resume. The model ONLY produces a JSON content file; a fixed builder script applies all formatting."
compatibility: "Requires: Node.js + docx (npm install docx). Optional for reading PDFs: Python + pypdf."
---

# Harvard CV Formatter for Data Professionals

## How this skill works (READ FIRST)

This skill is split into two parts. Keep them separate at all times.

| Part | Who does it | What it is |
|------|-------------|------------|
| **The brain** | YOU (the AI model) | Read the source CV, decide WHAT to write, fill in a JSON file. |
| **The hands** | `cv-builder.js` (fixed code) | Reads your JSON and applies ALL Harvard formatting, deterministically. |

**Your only job is to produce a valid `cv-data.json` file.**
**You must NEVER write `.docx` code, docx-library calls, tables, margins, or spacing.**
The builder already does all of that perfectly and identically every time. If you
try to format the document yourself, you will break it.

```
Source CV (PDF/DOCX/text)
        │
        ▼
   [ YOU: extract + optimize content honestly ]
        │
        ▼
     cv-data.json   ◄── your deliverable
        │
        ▼
   node cv-builder.js cv-data.json   ◄── fixed "hands"
        │
        ▼
   Name_Resume.docx   ◄── perfect formatting, guaranteed
```

---

## The honesty rule (NON-NEGOTIABLE)

This is the most important rule in this skill. Read it twice.

> **You may optimize LANGUAGE and STRUCTURE. You may NEVER invent FACTS.**

A CV is a legal/professional document. Inventing facts can cost the person a job
or get them fired. "Optimizing" does **not** mean making things up.

### What you MAY do (honest optimization)
- **Translate language** to the target field: "made reports" → "built reports/dashboards" — but only if they really made reports.
- **Use stronger active verbs**: "Designed", "Built", "Led", "Analyzed", "Optimized".
- **Reframe a real task** in data terms when the task genuinely involved data: if they tracked KPIs in Excel, you may say "tracked KPIs" using data vocabulary.
- **Neutralize/clarify a job title** to its honest function: e.g. "Assistant" → "Operations Coordinator | Executive Assistant" if that reflects real duties. You may append a data angle ONLY when real tasks support it (e.g. "| Data-Driven Process Optimization").
- **Reorder** content to put the most relevant items first.
- **Fix OCR/typo artifacts** from scanned CVs (e.g. isolated "G" → "&"), verifying it makes sense in context.

### What you MUST NEVER do (fabrication)
- ❌ **Invent numbers or metrics.** Do NOT add "45%", "10,000 records", "$200K", "3,500 users", "reduced time by X" unless that EXACT figure appears in the source CV. If the source has no number, write the bullet WITHOUT a number.
- ❌ **Invent job titles** that imply work the person never did (e.g. turning a library coordinator into a "Marketing Operations Manager").
- ❌ **Invent employers, projects, dashboards, tools, or certifications** not in the source.
- ❌ **Invent a KEY ANALYTICS PROJECTS section.** Include it ONLY if the source CV already has a projects section.
- ❌ **Add technologies** (Python, SQL, Power BI, AWS...) the person never listed or used.

> Rule of thumb: if you cannot point to the exact line in the source CV that supports
> a claim, DELETE the claim. A weaker true bullet always beats a stronger fake one.

If the source CV is thin, the correct output is a thin-but-honest CV — not an
impressive lie. Never pad with invented achievements.

---

## Workflow

### Step 1 — Read the source CV
- **PDF:** `python -c "import pypdf; r=pypdf.PdfReader('source.pdf'); print(chr(10).join(p.extract_text() for p in r.pages))"`
- **DOCX:** `python -c "from docx import Document; print(chr(10).join(p.text for p in Document('source.docx').paragraphs))"`
- **Plain text / pasted:** read it directly.

Extract: name, contact (no address), languages, education, technical skills,
work experience, projects (if any), publications (if any), certifications/courses.

### Step 2 — Ask the target role (if unknown)
Ask the user what role they are targeting (e.g. Data Analyst, Data Scientist,
Analytics Engineer, ML Engineer). This shapes which real skills/tasks you emphasize
— it does NOT permit inventing new ones.

### Step 3 — Fill in `cv-data.json`
- Copy `cv-data.example.json` as your starting structure.
- Follow `cv-data.schema.json` for field meanings.
- Put real, honestly-optimized content into each field.
- Omit any section the person doesn't have (leave the array out or empty).
- Keep `competencies` to a maximum of **15 items** (3 columns × 5 rows).

### Step 4 — Run the builder
```bash
node cv-builder.js cv-data.json
```
Output: `Name_Resume.docx` (the builder derives the filename from the name; you may
also pass an explicit second argument for the output path).

### Step 5 — Verify honesty before presenting
Re-read every bullet and confirm each one is backed by the source CV. Remove any
number or claim you cannot trace. Then present the `.docx` to the user.

---

## The JSON content guide

Below is what goes in each field. Formatting (bold, italics, tables, spacing) is
NOT your concern — the builder handles it. You only choose the TEXT.

### `name`
Full name in **Title Case**. Never ALL CAPS. → `"Alejandro Vargas López"`

### `contact`
No physical address. Phone as `"(+506) 8860-4332"`. Include `linkedin`/`github`
objects only if the person has them.

### `languages`
Array of `{ "lang", "level" }`. Levels like `"Native"`, `"Advanced (C1)"`.

### `education`
Reverse chronological. Each entry:
- `degree`: `"Degree Type | Field"` (e.g. `"Bachelor of Science | Chemical Engineering"`)
- `institution`: `"Institution | (Status: Year)"` (e.g. `"University of Costa Rica | (2021)"`)
- `relevant`: `"Relevant coursework: ..."` or `"Relevant experience: ..."`

### `competencies`
Max 15 short skill phrases the person ACTUALLY has. The builder lays them out in a
3-column table. Order strongest/most-relevant first.

### `experience`
Reverse chronological. Each job:
- `company`: `"Company | Location (Month Year - Month Year)"`
- `title`: honest title; optional data angle only if real tasks support it
- `subcontext`: optional team/area line (omit if not needed)
- `bullets`: 3–6 bullets, active verbs, **numbers only if real**

**Bullet transformation examples (honest):**
| Source says | You may write | You must NOT write |
|---|---|---|
| "Made weekly reports in Excel" | "Built weekly reports in Excel tracking key operational metrics" | "Built dashboards cutting reporting time by 45%" *(invented number)* |
| "Helped analyze customer issues" | "Analyzed customer issues to identify recurring patterns" | "Analyzed 10,000+ tickets reducing churn 22%" *(invented volume/metric)* |
| "Optimized a process, cut cost 20%" *(number is in source)* | "Optimized the process, achieving a 20% cost reduction" | — *(20% is real, keep it)* |

### `projects`
**Only if the source CV has a projects section.** Each `{ "title", "description" }`.
Keep real tools/metrics; never invent accuracy figures or dataset sizes.

### `publications`
Optional. Full citation strings, exactly as in the source.

### `development`
Last section. Certifications, courses, workshops the person actually completed.

---

## Non-negotiable rules (summary)

1. **You produce JSON only. Never write docx/formatting code.**
2. **Never fabricate** numbers, titles, employers, tools, projects, or certs.
3. **Numbers appear only if they exist in the source CV.**
4. **Name in Title Case**, never ALL CAPS.
5. **No physical address** in contact.
6. **KEY ANALYTICS PROJECTS only if the source has projects.**
7. **competencies ≤ 15 items.**
8. **Reverse chronological** for education and experience.
9. **When in doubt, cut the claim.** Honesty over impressiveness, always.

## Success checklist (before presenting)

- [ ] Every bullet is traceable to the source CV
- [ ] No invented numbers, percentages, volumes, or dollar amounts
- [ ] No invented titles, employers, tools, or projects
- [ ] Name is Title Case; contact has no address
- [ ] competencies has ≤ 15 items
- [ ] KEY ANALYTICS PROJECTS present only if the source had projects
- [ ] `node cv-builder.js cv-data.json` ran without errors
- [ ] The `.docx` opened and looks correct
