# Technical Requirements Document (TRD)

## PadhiOrugallu Exam Simulator (PES)

**Version:** 1.0  
**Date:** November 26, 2026  
**Companion Document:** `PRD.md`  
**Target Workspace:** Antigravity  

---

## 1. System Architecture Overview

### 1.1 Architectural Pattern
The **PadhiOrugallu Exam Simulator (PES)** will be built as a **Zero-Backend Static Single-Page Application (SPA)** paired with an **Offline Build-Time ETL (Extract, Transform, Load) Pipeline**.

```text
[PES.pdf (791 pages)]
        │
        ▼  (Build-Time Python ETL Script)
[public/data/questions.json]  +  [public/assets/logo.jpeg]
        │
        ▼  (Fetched once on App Mount & Indexed in Memory)
[React + Vite + Tailwind SPA]
   ├── Cascading Filter Engine (PI / ANO -> Subject -> Chapter)
   ├── Client-Side Full-Text Search Engine
   ├── 3D CSS Flip-Card Simulator & Answer Validator
   └── Live Session Analytics & localStorage Persistence
```

### 1.2 Architectural Rationale
* **Zero Server Cost & High Reliability:** All 1,000+ MCQs from `PES.pdf` compile into a single static JSON bundle (approx. $1.5\text{ MB}$ uncompressed, $\approx 350\text{ KB}$ Gzipped), eliminating database latency, API rate limits, and hosting costs.
* **Offline-Friendly:** Once loaded in the browser, cadets can practice with zero network dependency—critical for NCC camps or low-connectivity areas.
* **Instantaneous Search & Flips:** In-memory filtering and CSS hardware-accelerated 3D transforms guarantee $<50\text{ ms}$ response times.

---

## 2. Technology Stack & Dependencies

### 2.1 Frontend Application
* **Runtime & Build Tool:** Node.js ($\ge 20.x$), Vite ($\ge 5.x$)
* **UI Framework:** React 18+ with TypeScript (`.tsx`) for strict type safety across the MCQ schema and state machine.
* **Styling:** Tailwind CSS ($\ge 3.4$) with custom 3D transform utility classes.
* **Icons:** `lucide-react` (Check, X, RotateCw, Search, RotateCcw, ChevronLeft, ChevronRight, BookOpen).

### 2.2 Data Ingestion Pipeline (Offline ETL)
* **Language:** Python 3.10+
* **PDF Parsing Library:** `PyMuPDF` (`fitz`) — chosen for superior speed and layout retention across 791 pages compared to `pypdf`.
* **Validation:** Python `jsonschema` or Pydantic for strict schema enforcement before emitting `questions.json`.

---

## 3. Repository & Directory Structure

```text
padhiorugallu-exam-simulator/
├── docs/
│   ├── PRD.md
│   └── TRD.md
├── raw_assets/
│   ├── PES.pdf                     # Source 791-page question bank
│   └── 10T Logo 3d.jpeg            # Original 3D emblem
├── scripts/
│   ├── extract_pes_pdf.py          # ETL parser: PES.pdf -> questions.json
│   └── validate_dataset.py         # QA verifier for malformed MCQs
├── public/
│   ├── assets/
│   │   └── logo.jpeg               # Optimized copy of 10T Logo 3d.jpeg
│   └── data/
│       └── questions.json          # Generated structured MCQ dataset
├── src/
│   ├── types/
│   │   └── simulator.ts            # TypeScript interfaces
│   ├── hooks/
│   │   └── useSimulatorState.ts    # Core state, scoring, filtering & persistence
│   ├── utils/
│   │   └── searchEngine.ts         # Pre-indexed client-side keyword search
│   ├── components/
│   │   ├── Header.tsx              # Centered 3D Logo + tri-colored P E S title
│   │   ├── StatsBar.tsx            # Attempted, Correct, Accuracy % & Reset button
│   │   ├── FilterSearchBar.tsx     # Search input + PI/ANO toggle + dropdowns
│   │   ├── FlashcardStage.tsx      # Card navigation, progress bar & deck wrapper
│   │   └── FlipCard.tsx            # 3D CSS flip card (Front MCQ / Back Answer)
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css                   # Tailwind directives + 3D perspective CSS
├── index.html
├── package.json
├── tailwind.config.js
└── tsconfig.json
```

---

## 4. Data Pipeline & ETL Specification (`PES.pdf` $\rightarrow$ `questions.json`)

### 4.1 Source PDF Structural Mapping
The ETL script (`scripts/extract_pes_pdf.py`) must handle three distinct structural zones in `PES.pdf`:
1. **Zone A — PI Subjects (Pages 1–230):**
   * Subjects: Map Reading, Field Craft and Battle Craft (normalize typo *"Feeld Craft"*), Military Communication, Military Weapons and Equipment, Weapon Training, Drones, Armed Forces, Obstacle Training.
2. **Zone B — ANO Subjects (Pages 231–559):**
   * Subjects: NCC, National Integration, Border and Coastal Areas, Military History, SSCD, Environment and General Awareness, Disaster Management, Living with Nature, Physical and Mental Wellness.
3. **Zone C — Supplementary Extraction Bank (Pages 560–789):**
   * Contains additional MCQs labeled under *"EXTRACTION QSNS IN BTWN CHAPTER"* (FCBC Level I & II, Map Reading, Physical & Mental Wellness, SSCD, PDLS, Disaster Management, Military History, Weapon Training, Military Equipment, and Drones 100-Q SOP Bank).
   * **Mapping Rule:** Map each Zone C section under its corresponding parent `Category` (`PI` or `ANO`) and `Subject` with a clean chapter label (e.g., `"Supplementary Practice: Level I & II"` or `"Drone SOP Bank (Part 1–5)"`). Map `PDLS` under `ANO` $\rightarrow$ `Personality Development and Leadership`.

### 4.2 Normalization & Parsing Rules
* **Question Delimiters:** Match regex patterns `^(?:Q\d+\.|Question\s+\d+|\d+\.)\s+`.
* **Option Normalization:** `PES.pdf` uses mixed option formats: `(a)/(b)/(c)/(d)`, `(A)/(B)/(C)/(D)`, `1./2./3./4.`, bulleted lists, and multi-column layouts. The parser must extract exactly 4 clean option strings into a 0-indexed array `options: [string, string, string, string]`.
  * *Edge Case Handling:* True/False questions (2 options, e.g., MH-III Q9/Q10) or 5-option questions (e.g., DM-II Q5) must be supported gracefully by rendering `options.length` buttons dynamically rather than hardcoding 4.
* **Correct Answer Resolution:** Parse `Correct Answer:`, `Answer Key:`, or `Answer:` markers and map the letter/number (`a/A/1` $\rightarrow$ `0`, `b/B/2` $\rightarrow$ `1`, `c/C/3` $\rightarrow$ `2`, `d/D/4` $\rightarrow$ `3`) to `correctIndex`. Where a PDF key lists a dual answer or typo (e.g., `(b) / (a)`), prioritize the option explicitly marked `Correct.` inside the explanation block.
* **Text Sanitization:**
  * Strip page markers, stray PDF headers/footers, and broken hyphenation (`high-\naltitude` $\rightarrow$ `high-altitude`).
  * Convert raw LaTeX/OCR artifacts (e.g., `ext{kg}`, `ightarrow`, `$1~cm=1~km$`) into clean readable strings (`kg`, `→`, `1 cm = 1 km`).

### 4.3 Automated Validation Gate (`scripts/validate_dataset.py`)
The ETL build fails and logs an error report if any extracted record violates:
1. `id` is unique across the entire JSON array.
2. `category` $\in \{\text{"PI"}, \text{"ANO"}\}$.
3. `question.trim().length > 5`.
4. `options.length >= 2` and every option is non-empty.
5. `0 <= correctIndex < options.length`.
6. `explanation.trim().length > 0`.

---

## 5. Data Models & TypeScript Interfaces

Defined in `src/types/simulator.ts`:

```typescript
export type CategoryType = 'PI' | 'ANO';

export interface Question {
  id: string;                  // e.g., "PI-MR-01-Q01"
  category: CategoryType;      // "PI" | "ANO"
  subject: string;             // e.g., "Map Reading"
  chapter: string;             // e.g., "Chapter MR-I: Introduction to Maps..."
  question: string;            // Cleaned question stem
  options: string[];           // Typically 4 options
  correctIndex: number;        // 0-based index of the correct option
  correctAnswerText: string;   // Display text for card back
  explanation: string;         // Full explanation / option-wise breakdown
  searchBlob?: string;         // Pre-computed lowercase string (added at runtime)
}

export interface AnswerRecord {
  selectedIndex: number;
  isCorrect: boolean;
  timestamp: number;
}

export interface SimulatorState {
  category: CategoryType;
  selectedSubject: string;
  selectedChapter: string;
  searchQuery: string;
  currentIndex: number;
  isFlipped: boolean;
  answers: Record<string, AnswerRecord>; // Keyed by Question.id
}
```

---

## 6. Component Specifications & UI Engineering

### 6.1 `Header.tsx` (Branding & Identity)
* **Logo:** Render `/assets/logo.jpeg` centered with `h-24 md:h-28 w-auto object-contain drop-shadow-md mx-auto mb-2`.
* **Portal Title:** Render `<h1>` directly below the logo:
  * **P** (`text-[#D32F2F]` — NCC Red) + `adhiOrugallu `
  * **E** (`text-[#1A237E]` — NCC Navy Blue) + `xam `
  * **S** (`text-[#0288D1]` — NCC Sky Blue) + `imulator`
* Ensure responsive typography (`text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight`).

### 6.2 `StatsBar.tsx` (Live Analytics & Session Reset)
* **Derived Metrics (computed via `useMemo` from `state.answers`):**
  * `attempted = Object.keys(answers).length`
  * `correct = Object.values(answers).filter(a => a.isCorrect).length`
  * `accuracy = attempted === 0 ? 0 : Math.round((correct / attempted) * 1000) / 10` (1 decimal place, e.g., `85.7%`).
* **Reset Button:** Triggers `resetSession()`, which clears `answers`, resets `currentIndex = 0`, sets `isFlipped = false`, and clears `localStorage`.

### 6.3 `FilterSearchBar.tsx` (Cascading Dropdowns & Search)
* **Search Bar:**
  * Controlled `<input type="text">` with a debounced handler ($150\text{ ms}$) updating `searchQuery`.
  * Includes a clear (`×`) button when `searchQuery.length > 0`.
  * When `searchQuery` is active, display an active-filter banner: *"Showing $N$ results for '<query>' across all PI & ANO subjects"* and visually mute/disable the cascading dropdowns (or allow clicking a dropdown to clear search and jump to that chapter).
* **Cascading Selectors:**
  1. **PI / ANO Toggle:** Switching `category` automatically sets `selectedSubject` to the first subject in that category, `selectedChapter` to its first chapter, `currentIndex = 0`, and `isFlipped = false`.
  2. **Subject Pull-Down (`<select>`):** Changing `selectedSubject` automatically updates `selectedChapter` to the first chapter of the newly chosen subject and resets `currentIndex = 0`, `isFlipped = false`.
  3. **Chapter Pull-Down (`<select>`):** Changing `selectedChapter` loads that chapter's deck and resets `currentIndex = 0`, `isFlipped = false`.

### 6.4 `FlipCard.tsx` (3D Flashcard Mechanics & Color Feedback)
* **3D CSS Implementation (`index.css`):**
  ```css
  .perspective-1000 { perspective: 1000px; }
  .transform-style-3d { transform-style: preserve-3d; }
  .backface-hidden { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
  .rotate-y-180 { transform: rotateY(180deg); }
  ```
* **Transition:** `transition-transform duration-500 ease-in-out` on the inner card wrapper when `isFlipped` toggles.
* **Front Face:**
  * Displays metadata pill (`Category • Subject • Chapter`) and progress (`Question X of Y`).
  * Renders option buttons (`A`, `B`, `C`, `D`).
  * **Visual State Logic per Option `idx`:**
    * *Unanswered:* Neutral white/slate border, hover highlight.
    * *Selected & Correct (`selectedIndex === idx && isCorrect`):* Green fill (`bg-green-100 border-green-600 text-green-900`) + `CheckCircle2` icon.
    * *Selected & Incorrect (`selectedIndex === idx && !isCorrect`):* Red fill (`bg-red-100 border-red-600 text-red-900`) + `XCircle` icon.
    * *Unselected after Answer:* Slightly dimmed (`opacity-60 cursor-not-allowed`), options locked to prevent score manipulation.
  * **Flip Action Button:** `"Flip Card to Reveal Answer & Explanation"` (always available so cadets can either test themselves or peek at the explanation).
* **Back Face (`rotate-y-180`):**
  * **Correct Answer Banner:** Highlighted green box showing the exact correct option letter and text.
  * **Explanation Container:** Scrollable container (`max-h-[320px] overflow-y-auto`) formatting option-wise explanations cleanly so lengthy PDF explanations never overflow or clip the 3D card.
  * **Back Actions:** `"Flip Back to Question"` button and `"Next Question →"` button.

---

## 7. State Management & Persistence

* **Hook:** `src/hooks/useSimulatorState.ts`
* **Data Loading:** Fetches `/data/questions.json` once on mount, builds the `searchBlob` for each question, and constructs a memoized lookup hierarchy:
  ```typescript
  // Structure: Record<CategoryType, Record<SubjectName, ChapterName[]>>
  ```
* **Session Persistence:**
  * Save `answers`, `category`, `selectedSubject`, `selectedChapter`, and `currentIndex` to `localStorage` under key `pes_simulator_state_v1`.
  * Wrap `localStorage` reads/writes in `try/catch` blocks to ensure safe fallback in private browsing modes.
  * Clicking **Reset Session** removes `pes_simulator_state_v1` and resets state cleanly.

---

## 8. Client-Side Search Engine Specification

Defined in `src/utils/searchEngine.ts`:
* **Indexing (on load):** For each question, concatenate and lowercase:
  `searchBlob = `${q.subject} ${q.chapter} ${q.question} ${q.options.join(' ')} ${q.explanation}`.toLowerCase()`
* **Query Execution:**
  * Split trimmed query into space-separated tokens (multi-word AND matching).
  * Return all questions where **every** token appears in `q.searchBlob`.
  * Example: Searching `"INSAS range"` matches questions containing both `"insas"` and `"range"`.
* **Empty State:** If 0 questions match, render a clean empty-state card with a `"Clear Search"` button.

---

## 9. Non-Functional Requirements

### 9.1 Performance Targets
* **Initial Load (FCP):** $< 1.5\text{ s}$ on 4G mobile networks.
* **Search Latency:** $< 50\text{ ms}$ across 1,200+ questions.
* **Animation Frame Rate:** Smooth $60\text{ fps}$ 3D card flip using GPU-composited `transform` properties only.

### 9.2 Accessibility (WCAG 2.1 AA)
* **Color-Blind Safety:** Never rely solely on Green/Red color; pair every answered state with explicit icons (`✓` / `✗`) and ARIA labels (`aria-label="Correct answer"` / `aria-label="Incorrect answer"`).
* **Keyboard Navigation:**
  * `ArrowLeft` / `ArrowRight`: Previous / Next card (disabled while focus is inside the search input).
  * `Space` / `Enter`: Flip active card (when not focused on a button/input).
  * `1`, `2`, `3`, `4` (or `A`, `B`, `C`, `D`): Select corresponding option on an unanswered card.

### 9.3 Responsive Breakpoints
* **Mobile (`< 640px`):** Stacked dropdowns, full-width flashcard, thumb-friendly 48px minimum tap targets for MCQ options.
* **Tablet & Desktop (`>= 768px`):** 3-column filter bar, centered `max-w-3xl` flashcard stage.

---

## 10. Quality Assurance & Testing Plan

### 10.1 Data Integrity Testing
* Run `python scripts/validate_dataset.py` after PDF extraction.
* Spot-check 5 random questions from every PI and ANO subject against `PES.pdf` to verify `correctIndex` alignment and explanation completeness.

### 10.2 Functional & Unit Testing
* **Scoring Accuracy Test:** Verify `0/0` $\rightarrow$ `0%`, `3/4` $\rightarrow$ `75%`, and verify clicking an already-answered card does not increment `Attempted`.
* **Cascading Filter Test:** Verify toggling `PI` $\leftrightarrow$ `ANO` updates Subjects, Chapters, and Card 1 without leaving stale chapter selections.
* **Search & Restore Test:** Verify typing a keyword filters globally and clearing the search bar restores the exact previously selected chapter.
* **Reset Test:** Verify clicking `Reset Session` zeroes all 3 counters, unlocks all options, and flips the active card back to the Front face.

### 10.3 Build & Deployment
* **Production Build:** `npm run build` produces a static `/dist` folder.
* **Deployment Targets:** Ready for zero-config deployment to Vercel, Netlify, Cloudflare Pages, or GitHub Pages.