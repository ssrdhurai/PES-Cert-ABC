# Implementation Plan (Google Antigravity Edition)

## PadhiOrugallu Exam Simulator (PES)

**Version:** 1.0  
**Date:** November 26, 2026  
**Workspace:** Google Antigravity  
**Companion Docs:** `PRD.md`, `TRD.md`, `UI_UX_Brief.md`, `Backend_Schema.md`

---

## 1. Antigravity Workspace Preparation

Before issuing your first agent task in **Google Antigravity**, create a clean project folder and place your documentation and source assets in the exact structure below so the Antigravity agents can reference them directly without guesswork.

```text
padhiorugallu-exam-simulator/
├── docs/
│   ├── PRD.md
│   ├── TRD.md
│   ├── UI_UX_Brief.md
│   ├── Backend_Schema.md
│   └── Implementation_Plan.md
└── raw_assets/
    ├── PES.pdf                  # 791-page NCC MCQ Question Bank
    └── 10T Logo 3d.jpeg         # 3D Unit Emblem
```

### Recommended Build Strategy
* **Track A — Core Release (Phases 1–6):** Build the high-speed, zero-backend **React + Vite + Tailwind + TypeScript SPA** powered by a build-time extracted `public/data/questions.json`. This delivers 100% of the requested features (instant search across all 791 pages, 3D flip cards, Green/Red validation, live Attempted/Correct/Accuracy %, Reset) with zero hosting cost and offline camp usability.
* **Track B — Optional Full-Stack Upgrade (Phase 7):** Connect PostgreSQL + Prisma + REST API using `docs/Backend_Schema.md` if you later want multi-device cadet accounts, instructor analytics, or cloud database storage.

---

## 2. Phased Implementation Roadmap

### Phase 1: Project Scaffolding & Asset Setup
**Objective:** Initialize the Vite + React + TypeScript + Tailwind CSS project and configure the 3D logo and 3D CSS utilities.

**Key Tasks:**
1. Scaffold Vite React-TS project in the workspace root.
2. Install dependencies: `tailwindcss`, `postcss`, `autoprefixer`, `lucide-react`.
3. Copy `raw_assets/10T Logo 3d.jpeg` to `public/assets/logo.jpeg`.
4. Add custom 3D flip-card perspective classes (`perspective-1000`, `transform-style-3d`, `backface-hidden`, `rotate-y-180`) in `src/index.css`.
5. Configure Google Font (`Inter` / `Plus Jakarta Sans`) and page title (`PadhiOrugallu Exam Simulator`) in `index.html`.

**Antigravity Agent Prompt (Phase 1):**
> *"Read `docs/TRD.md` and `docs/UI_UX_Brief.md`. Initialize a Vite + React + TypeScript + Tailwind CSS project in the root directory. Install `lucide-react`. Copy `raw_assets/10T Logo 3d.jpeg` to `public/assets/logo.jpeg`. Configure `src/index.css` with Tailwind directives and the 3D flip-card transform utility classes specified in `TRD.md` Section 6.4. Update `index.html` with the title 'PadhiOrugallu Exam Simulator' and Inter font. Verify `npm run dev` starts cleanly."*

**Verification Gate:**
* `npm run dev` runs with zero console or TypeScript errors.
* `/assets/logo.jpeg` is accessible in the browser.

---

### Phase 2: `PES.pdf` Data Extraction & Validation Pipeline
**Objective:** Convert all 791 pages of `raw_assets/PES.pdf` into a clean, validated `public/data/questions.json` dataset covering all PI Subjects, ANO Subjects, and Supplementary Extraction Banks.

**Key Tasks:**
1. Set up a Python virtual environment and install `pymupdf` (`fitz`).
2. Write `scripts/extract_pes_pdf.py` following `TRD.md` Section 4:
   * Map **Zone A (Pages 1–230)** to `category: "PI"`.
   * Map **Zone B (Pages 231–559)** to `category: "ANO"`.
   * Map **Zone C (Pages 560–789)** supplementary banks to their respective parent `PI` or `ANO` subjects as dedicated chapters (including `PDLS` under `ANO -> Personality Development and Leadership`).
   * Normalize option formats (`(a)-(d)`, `(A)-(D)`, `1.-4.`), fix OCR typos (e.g., `"Feeld Craft"` $\rightarrow$ `"Field Craft"`), clean broken hyphenation, and resolve `correctIndex`.
3. Write `scripts/validate_dataset.py` to enforce schema integrity (unique IDs, valid `correctIndex`, non-empty options and explanations).
4. Generate a summary report (`scripts/extraction_report.txt`) listing total questions per Category, Subject, and Chapter.

**Antigravity Agent Prompt (Phase 2):**
> *"Read `docs/PRD.md` Section 4 and `docs/TRD.md` Section 4. Create `scripts/extract_pes_pdf.py` using PyMuPDF (`fitz`) to parse `raw_assets/PES.pdf` into `public/data/questions.json` matching the exact schema in `TRD.md` Section 5. Handle all three zones (PI Subjects, ANO Subjects, and the Supplementary Extraction Banks from page 560 onward). Normalize mixed option markers (`(a)-(d)`, `(A)-(D)`, `1-4`) and OCR artifacts. Then create and run `scripts/validate_dataset.py` to verify 0 malformed records and print a subject-by-subject question count summary."*

**Verification Gate:**
* `scripts/validate_dataset.py` exits with status `0` (zero invalid records).
* Both `PI` (8 subjects) and `ANO` (10+ subjects) appear in `questions.json` with all chapters and explanations intact.
* Spot-check at least 5 random questions in `questions.json` against `PES.pdf`.

---

### Phase 3: Core State Management, Cascading Filters & Global Search
**Objective:** Build the TypeScript types, in-memory search engine, and custom React state hook that power cascading dropdowns, keyword search, scoring, and session reset.

**Key Tasks:**
1. Create `src/types/simulator.ts` (`Question`, `CategoryType`, `AnswerRecord`, `SimulatorState`).
2. Create `src/utils/searchEngine.ts` with pre-computed lowercase `searchBlob` indexing and multi-word `AND` keyword matching across all questions, options, and explanations.
3. Create `src/hooks/useSimulatorState.ts`:
   * Fetch `/data/questions.json` on mount and build the `Category -> Subject -> Chapter` lookup tree.
   * Handle cascading updates (toggling `PI`/`ANO` updates Subject & Chapter automatically; changing Subject updates Chapter automatically).
   * Lock options on answered cards to prevent double-counting.
   * Compute live `attempted`, `correct`, and `accuracy` (`0%` when `attempted === 0`).
   * Implement `resetSession()` and optional `localStorage` sync (`pes_simulator_state_v1`).

**Antigravity Agent Prompt (Phase 3):**
> *"Read `docs/TRD.md` Sections 5, 7, and 8. Implement `src/types/simulator.ts`, `src/utils/searchEngine.ts`, and `src/hooks/useSimulatorState.ts`. Ensure cascading selection between PI/ANO, Subject, and Chapter always resets the card index to 0 and unflipped state, that answering a question locks that card and updates Attempted/Correct/Accuracy %, that global keyword search filters across the entire dataset with `<50ms` responsiveness, and that `resetSession()` cleanly resets all answers and `localStorage`."*

**Verification Gate:**
* TypeScript compiles cleanly (`npx tsc --noEmit`).
* Unit tests (or Vitest checks) confirm accuracy math, cascading resets, and multi-word search matching.

---

### Phase 4: Branded Header, Live Stats Bar & Filter/Search UI
**Objective:** Build the top-half UI components strictly matching `UI_UX_Brief.md`.

**Key Tasks:**
1. Build `src/components/Header.tsx`:
   * Centered `/assets/logo.jpeg` (`96px` mobile / `116px` desktop) with subtle 3D drop shadow.
   * Portal title directly below: **P** (`#D32F2F`) `adhiOrugallu` **E** (`#1A237E`) `xam` **S** (`#0288D1`) `imulator`.
   * Subtitle: *"NCC Certificate & Selection Exam Practice Portal — PI & ANO Subjects"*.
2. Build `src/components/StatsBar.tsx`:
   * Live counters for **Attempted**, **Correct**, and color-coded **Accuracy %** using `tabular-nums`.
   * **Reset Session** button with icon and brief reset confirmation feedback.
3. Build `src/components/FilterSearchBar.tsx`:
   * Prominent global **Search Bar** with debounced input ($150\text{ ms}$), clear (`×`) button, and active match count banner.
   * **PI / ANO** segmented toggle.
   * Cascading **Subject** and **Chapter** pull-down menus displaying question counts per chapter.

**Antigravity Agent Prompt (Phase 4):**
> *"Read `docs/UI_UX_Brief.md` Sections 2, 3, and 4.1–4.2. Build `src/components/Header.tsx`, `src/components/StatsBar.tsx`, and `src/components/FilterSearchBar.tsx`. Follow the exact NCC tri-color hex codes (`#D32F2F` for P, `#1A237E` for E, `#0288D1` for S) with `public/assets/logo.jpeg` centered directly above the title. Ensure full mobile responsiveness and accessible ARIA labels."*

**Verification Gate:**
* Visual inspection in Antigravity's built-in browser confirms centered 3D logo, distinct **P E S** colors, clean dropdown cascading, and live search banner.

---

### Phase 5: Interactive 3D Flip Card & Navigation Stage
**Objective:** Build the centerpiece 3D flashcard simulator with Green/Red instant answer validation, back-side explanation reveal, and smooth card-to-card navigation.

**Key Tasks:**
1. Build `src/components/FlipCard.tsx`:
   * **Front Face:** Breadcrumb (`Category • Subject • Chapter`), question text, dynamic option buttons (`A`, `B`, `C`, `D`).
   * **Instant Color Feedback:** Selected option turns **Green** (`#DCFCE7` fill / `#16A34A` border + `✓` icon) if right, or **Red** (`#FEE2E2` fill / `#DC2626` border + `✗` icon + subtle shake) if wrong.
   * **Flip Trigger:** `"Flip Card for Answer & Explanation"` button triggers 500ms 3D `rotateY(180deg)` animation.
   * **Back Face:** Reveals **Correct Answer** callout box + scrollable, cleanly formatted **Explanation** + `"Flip Back"` and `"Next Question →"` buttons.
2. Build `src/components/FlashcardStage.tsx`:
   * Chapter progress bar (`Question X of Y`).
   * `[ ← Previous ]`, `[ 🔄 Flip Card ]`, `[ Next → ]` navigation controls.
   * Empty state for 0 search results and end-of-chapter completion summary card.
3. Wire keyboard shortcuts (`A–D` / `1–4` to answer, `Space` to flip, `←`/`→` to navigate, `/` to focus search) and assemble everything in `src/App.tsx`.

**Antigravity Agent Prompt (Phase 5):**
> *"Read `docs/UI_UX_Brief.md` Sections 4.3, 5, and 6, and `docs/TRD.md` Section 6.4. Build `src/components/FlipCard.tsx`, `src/components/FlashcardStage.tsx`, and wire the full application in `src/App.tsx`. Ensure clicking an option immediately turns it Green (if correct) or Red (if wrong) with `✓`/`✗` icons, updates the live scoreboard, and allows flipping the card in 3D to reveal the correct answer and full explanation. Add keyboard shortcuts, no-results empty state, and chapter completion summary."*

**Verification Gate:**
* Selecting a right answer turns it green and increments `Attempted` + `Correct`.
* Selecting a wrong answer turns it red and increments `Attempted` only.
* Flipping reveals the correct answer and full explanation without text clipping.
* Navigating to the next card resets the flip state to Front.

---

### Phase 6: Automated Browser QA, Performance Polish & Deployment
**Objective:** Use Antigravity's browser verification capabilities to test every user journey across desktop and mobile viewports, then build for production.

**Key Tasks:**
1. Run end-to-end verification in Antigravity Browser Agent:
   * Verify logo & **P E S** tri-color header on Desktop (`1440px`) and Mobile (`390px`).
   * Test `PI` $\rightarrow$ `Map Reading` $\rightarrow$ `MR-I` and `ANO` $\rightarrow$ `Military History` $\rightarrow$ `MH-I`.
   * Test global keyword search (e.g., `"INSAS"`, `"Prismatic Compass"`, `"Kargil"`, `"DGCA"`) and clearing search.
   * Test answering 2 correct + 1 wrong $\rightarrow$ confirm `Attempted: 3`, `Correct: 2`, `Accuracy: 66.7%`.
   * Test **Reset Session** $\rightarrow$ confirm `0 / 0 / 0%` and unlocked options.
2. Run production build (`npm run build`) and verify bundle size and preview (`npm run preview`).
3. Deploy `/dist` to Vercel, Netlify, or Cloudflare Pages.

**Antigravity Agent Prompt (Phase 6):**
> *"Start the dev server and use the browser agent to perform an end-to-end QA pass across both desktop (1440x900) and mobile (390x844) viewports. Verify: (1) centered 3D logo and tri-colored P E S title, (2) PI/ANO cascading Subject and Chapter dropdowns, (3) Green/Red answer feedback and 3D flip reveal of answer + explanation, (4) keyword search for 'INSAS' and 'Kargil', and (5) live Attempted/Correct/Accuracy % counters and Reset Session button. Fix any layout, overflow, or console issues found, then run `npm run build` to confirm a clean production build."*

---

### Phase 7 (Optional): Full-Stack Backend Upgrade
**Objective:** Migrate from static `questions.json` + `localStorage` to a live PostgreSQL database and REST API as defined in `docs/Backend_Schema.md`.

**Key Tasks:**
1. Provision PostgreSQL (e.g., Supabase or Neon) and run `database/schema.sql` or `npx prisma migrate dev`.
2. Write `scripts/seed_db.ts` to upsert `public/data/questions.json` into `categories`, `subjects`, `chapters`, and `questions`.
3. Implement `/api/v1` endpoints (`GET /hierarchy`, `GET /chapters/:id/questions`, `GET /questions/search`, `POST /sessions`, `POST /sessions/:id/attempts`, `POST /sessions/:id/reset`).
4. Swap `useSimulatorState.ts` data fetches from static JSON to the `/api/v1` endpoints.

**Antigravity Agent Prompt (Phase 7 — Optional):**
> *"Read `docs/Backend_Schema.md`. Scaffold a Node.js + Express/Fastify + Prisma backend using the Prisma schema in Section 4, write `scripts/seed_db.ts` to ingest `public/data/questions.json`, implement all six `/api/v1` REST endpoints with Zod validation, and update `src/hooks/useSimulatorState.ts` to consume the live API."*

---

## 3. Key Risks & Mitigation Plan

| Risk | Impact | Mitigation in Antigravity |
| :--- | :--- | :--- |
| **Inconsistent MCQ formatting in 791-page `PES.pdf`** | Missing options, broken question stems, or mismatched answer keys. | Run `scripts/validate_dataset.py` as a strict gate in Phase 2; log any skipped/anomalous pages to a review file so the agent can refine regex rules iteratively until 100% pass. |
| **Long explanations overflowing the 3D Flip Card** | Clipped text or broken 3D backface layout on mobile. | Enforce a fixed/min-height card container with an internally scrollable explanation body (`overflow-y-auto max-h-[340px]`) and clean paragraph breaks. |
| **Dual/ambiguous keys in source PDF** (e.g., `(b) / (a)`) | Wrong option marked as correct in simulator. | Cross-verify `correctIndex` against the option labeled `Correct.` inside the explanation block during ETL parsing. |
| **Large JSON payload slow on mobile** | Delayed initial load on 3G/4G networks. | Strip redundant whitespace when emitting `questions.json` and rely on Gzip/Brotli compression on Vercel/Netlify ($\approx 350\text{ KB}$ transfer). |

---

## 4. Final Pre-Launch Checklist

- [ ] `10T Logo 3d.jpeg` is crisp and centered directly above **P**adhiOrugallu **E**xam **S**imulator.
- [ ] Letters **P**, **E**, and **S** are styled in three distinct colors (`#D32F2F`, `#1A237E`, `#0288D1`).
- [ ] All **PI** and **ANO** subjects and chapters from `PES.pdf` are selectable via cascading pull-downs.
- [ ] Clicking an MCQ option turns it **Green** (correct) or **Red** (incorrect) with `✓`/`✗` icons.
- [ ] Flipping the card smoothly reveals the **Correct Answer** and full **Explanation**.
- [ ] Global **Search Bar** searches any keyword across the entire PDF dataset instantaneously.
- [ ] **Attempted**, **Correct**, and **Accuracy %** update live and reset cleanly via the **Reset Session** button.
- [ ] Tested on mobile and desktop with zero console errors and a passing `npm run build`.