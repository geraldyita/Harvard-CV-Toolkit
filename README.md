# Harvard CV Toolkit

Generate Harvard-format CVs (.docx) for data roles **without depending on a powerful
AI model**. All formatting lives in a fixed builder script, so even a free/basic
model can produce a perfect CV — it only has to fill in a simple JSON file.

## Why this exists

Previously, the AI model rewrote ~300 lines of formatting code for every CV. That
made the output depend on how "smart" the model was, and the formatting could break.

This toolkit splits the work:

- **The model (the brain):** reads the source CV and writes `cv-data.json` — just content.
- **`cv-builder.js` (the hands):** turns that JSON into a perfectly formatted `.docx`, identically every time.

Result: you can run this on a personal laptop with any free model and still get
the same exact formatting you'd get from a top-tier model.

## What's in this folder

| File | Purpose |
|------|---------|
| `cv-builder.js` | Fixed builder. JSON → `.docx`. **Never edit the formatting.** |
| `cv-data.schema.json` | Describes every field the JSON can contain. |
| `cv-data.example.json` | A complete fictional example showing every section. |
| `SKILL.md` | Instructions for the AI model: how to fill the JSON honestly. |
| `package.json` | Lets `npm install` pull the `docx` dependency automatically. |
| `README.md` | This file. |

> `cv-data.json` is your personal working file (the person you're building a CV
> for). It is git-ignored, so real personal data never gets committed. The
> `cv-data.example.json` shipped in the repo is fictional on purpose.

## Requirements

You only need **one** thing installed beforehand:

- **Node.js** (the LTS version from https://nodejs.org). Check it with `node --version`.

Everything else (the `docx` library, and optionally `pypdf` to read PDF source CVs)
can be installed **by the AI for you in your first session** — see below. You do
**not** have to run any install commands yourself.

## First session on a new laptop (let the AI set it up)

1. Download/copy the `cv-toolkit` folder onto the laptop.
2. Open the folder in VS Code (with GitHub Copilot or any AI chat).
3. Paste this message to the chat:

   > *Read `SKILL.md` and `README.md` in this folder so you understand the toolkit.
   > Then install the dependencies it needs (`npm install`, and `pip install pypdf
   > python-docx` if available). Confirm when the setup is ready.*

The AI will read the skill, run the installs, and tell you when it's ready. That's
the whole setup — once per laptop.

## Making a CV (every session)

Once set up, the normal flow is:

1. Open the `cv-toolkit` folder in VS Code.
2. Give the AI the source CV (drag in a PDF/DOCX, or paste the text) and say:

   > *Follow `SKILL.md`. Here is the source CV. Target role: **Data Analyst**.
   > Generate `cv-data.json` (do NOT invent any numbers), then run the builder.*

3. The AI reads the CV, writes `cv-data.json`, and runs `node cv-builder.js cv-data.json`.
4. Open the generated `Name_Resume.docx`.

> Tip: if a new chat session "forgets" the rules, just tell it to read `SKILL.md`
> again first. The AI does not remember between sessions — `SKILL.md` is its memory.

### Doing it by hand (no AI)
1. Copy `cv-data.example.json` to `cv-data.json`.
2. Replace the content with the person's real information (see `cv-data.schema.json`).
3. Run `node cv-builder.js cv-data.json`.

## The golden rule: honesty

This toolkit optimizes **language and structure**, never **facts**.

- ✅ Reframe real tasks with stronger, data-oriented wording.
- ❌ Never invent numbers, metrics, job titles, employers, tools, or projects.

If a number isn't in the source CV, it must not appear in the output. A weaker true
statement always beats a stronger false one. See `SKILL.md` for the full rules.

## Command reference

```bash
# Generate, auto-naming the output from the person's name
node cv-builder.js cv-data.json

# Generate with an explicit output path
node cv-builder.js cv-data.json "John_Smith_Resume.docx"
```

The builder validates required fields (name, contact, experience) and the 15-item
competencies limit, and will print clear errors if something is missing.
