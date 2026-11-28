# Product Requirements Document (PRD)
## PadhiOrugallu Exam Simulator (PES)

**Version:** 1.0  
**Date:** November 26, 2026  
**Target Environment:** Antigravity (Agentic Development Workspace)  
**Source Assets:** `PES.pdf` (791-page NCC MCQ Question Bank), `10T Logo 3d.jpeg` (3D Unit Emblem)

---

## 1. Project Overview

### 1.1 Executive Summary
The **PadhiOrugallu Exam Simulator (PES)** is an interactive, web-based flashcard and multiple-choice question (MCQ) practice portal designed specifically for **National Cadet Corps (NCC)** cadets. It transforms the comprehensive 791-page `PES.pdf` curriculum—covering both **Permanent Instructor (PI)** and **Associate NCC Officer (ANO)** taught subjects—into a fast, engaging, flip-card study experience.

### 1.2 Purpose & Vision
NCC cadets preparing for **Certificate Examinations ('A', 'B', and 'C')**, **Thal Sainik Camp (TSC)**, **Republic Day Camp (RDC)**, or **Armed Forces / SSB Selections** need an accessible way to drill high-volume theoretical and technical syllabus content. PES replaces static PDF reading with active recall, instant visual feedback, and detailed option-by-option explanations.

### 1.3 Branding & Visual Identity
* **Portal Name:** **P**adhiOrugallu **E**xam **S**imulator
* **Logo Placement:** The attached 3D emblem (`10T Logo 3d.jpeg`, depicting the Kakatiya Kala Thoranam, NCC Tri-Color Shield, and "10T" insignia) must be displayed **centered directly above** the portal name.
* **Typography Highlighting:** The first letter of each word in the portal title—**P**, **E**, and **S**—must be styled in **three distinct colors**.
  * *Recommended Palette (derived directly from the NCC Tri-Color Shield in the logo):*
    * **P** (PadhiOrugallu): NCC Army Red (`#D32F2F`)
    * **E** (Exam): NCC Navy Deep Blue (`#1A237E`)
    * **S** (Simulator): NCC Air Force Sky Blue (`#0288D1`)
    * Remaining letters: Clean dark slate (`#1E293B`) on light mode or crisp white (`#F8FAFC`) on dark mode.

---

## 2. Goals & Objectives

### 2.1 Primary Goals
1. **Active Recall Mastery:** Enable cadets to test their knowledge chapter-by-chapter using interactive 3D flip cards rather than passive reading.
2. **Instant Concept Reinforcement:** Provide immediate green/red visual validation upon answer selection, paired with rich explanations on the reverse side of the card.
3. **Structured Syllabus Navigation:** Mirror the official NCC instructional split between **PI Subjects** and **ANO Subjects** via intuitive cascading dropdowns.
4. **Rapid Revision via Search:** Allow cadets to instantly search any term, weapon specification, battle name, or acronym across the entire 791-page dataset.

### 2.2 Measurable Objectives
* **100% Content Coverage:** Successfully parse and index all chapters and MCQs from `PES.pdf` into a clean, structured JSON dataset.
* **Zero-Latency Interaction:** Card flips, answer validation, and keyword search filtering across 1,000+ MCQs must execute in under $100\text{ ms}$ client-side.
* **Cross-Device Usability:** Fully responsive layout usable on mobile smartphones (primary device for NCC cadets) as well as tablets and desktops.

---

## 3. Target Audience

* **Primary Users:** NCC Cadets (Junior Division/Wing & Senior Division/Wing) preparing for 'A', 'B', and 'C' Certificate exams, camp selections, and competitive defense entries.
* **Secondary Users:** PI Staff, ANOs, and Senior Under Officers (SUOs) conducting classroom revision quizzes or briefing sessions.

---

## 4. Content Taxonomy & Data Architecture

### 4.1 Curriculum Hierarchy (Extracted from `PES.pdf`)
The simulator must organize all questions into a 3-tier hierarchy: **Category $\rightarrow$ Subject $\rightarrow$ Chapter**.

#### Category 1: PI Subjects (Permanent Instructor)
1. **Map Reading** *(Chapters MR-I to MR-IX, MR-XI to MR-XIII + Supplementary Bank)*
2. **Field Craft and Battle Craft** *(Chapters FCBC-I to FCBC-VII + Level I & II Extraction Bank)*
3. **Military Communication** *(Chapters MC-I to MC-III)*
4. **Military Weapons and Equipment** *(Chapters MWE-I to MWE-III)*
5. **Weapon Training** *(Chapters WT-I to WT-V + Supplementary Bank)*
6. **Drones** *(Chapters D-I to D-V + 100-Question SOP Bank)*
7. **Armed Forces** *(Chapters AF-I to AF-VI)*
8. **Obstacle Training** *(Chapter OT-I)*

#### Category 2: ANO Subjects (Associate NCC Officer)
1. **NCC** *(Chapters NCC-I to NCC-III)*
2. **National Integration** *(Chapters NI-I to NI-II)*
3. **Border and Coastal Areas** *(Chapters BCA-I to BCA-III)*
4. **Military History** *(Chapters MH-I to MH-VIII + Supplementary Bank)*
5. **SSCD (Social Service and Community Development)** *(Chapters SSCD-I to SSCD-VI + Supplementary Bank)*
6. **Environment and General Awareness** *(Chapters EA-I to EA-III, GA-I to GA-III)*
7. **Disaster Management** *(Chapters DM-I to DM-VII + Supplementary Bank)*
8. **Living with Nature** *(Chapters LWN-I to LWN-II)*
9. **Physical and Mental Wellness** *(Chapters PMW-I to PMW-IX + Supplementary Bank)*
10. **Personality Development and Leadership (PDLS)** *(Supplementary/Extraction Bank)*
11. *(Note: `Cyber Science`, `Career Counselling`, and `Morals & Ethics` appear in the PDF Table of Contents on p. 231; any extracted questions relating to these topics should be mapped cleanly or tagged as "Coming Soon" if no standalone MCQ chapter exists in the source PDF.)*

### 4.2 Data Ingestion & Normalization Requirements
Because `PES.pdf` contains mixed formatting across 791 pages, a build-time preprocessing script (Python/Node.js) must convert `PES.pdf` into a static `questions.json` file with the following normalization rules:
* Normalize option labels `(a)/(b)/(c)/(d)`, `(A)/(B)/(C)/(D)`, and `1/2/3/4` into a unified 4-option array `["...", "...", "...", "..."]` with standardized `A`, `B`, `C`, `D` indicators.
* Clean up OCR artifacts (e.g., normalize "Feeld Craft" to "Field Craft", fix broken line wraps, and preserve mathematical/degree notation).
* Merge the "Extraction Questions in Between Chapters" (Pages 560–789) either as dedicated **"Additional / Advanced Practice"** chapters under their respective Subjects so no question is left behind.

### 4.3 JSON Data Schema
```json
{
  "id": "PI-MR-01-Q01",
  "category": "PI",
  "subject": "Map Reading",
  "chapter": "Chapter MR-I: Introduction to Maps and Conventional Signs, Scales & Grid Systems",
  "question": "Map that represents boundaries of state & countries is?",
  "options": [
    "Political map",
    "Statistical maps",
    "Geographical maps",
    "Relief maps"
  ],
  "correctIndex": 0,
  "correctAnswerText": "(a) Political map",
  "explanation": "(a) Political maps: Correct. Political maps specifically show administrative boundaries, states, national borders, and capitals. (b) Statistical maps: Incorrect...",
  "keywords": ["political map", "boundaries", "countries", "MR-I"]
}
```

---

## 5. Functional Requirements

### 5.1 Header & Branding
* **FR-1.1:** Display `10T Logo 3d.jpeg` centered at the top of the page with subtle drop-shadow/elevation matching its 3D relief aesthetic.
* **FR-1.2:** Directly below the logo, render the portal title **PadhiOrugallu Exam Simulator** with **P**, **E**, and **S** styled in three distinct colors.

### 5.2 Cascading Navigation & Selection Controls
* **FR-2.1 (Category Selection):** Interactive segmented control / radio buttons / toggle to choose between **PI Subjects** and **ANO Subjects**.
* **FR-2.2 (Subject Dropdown):** A pull-down menu dynamically populated with the list of subjects belonging to the selected Category (PI or ANO).
* **FR-2.3 (Chapter Dropdown):** A pull-down menu dynamically populated with the chapters belonging to the selected Subject. Selecting a chapter immediately loads its MCQ deck and resets the card pointer to Card 1.

### 5.3 Interactive Flashcard (Flip Card) System
* **FR-3.1 (Card Front):** Displays:
  * Breadcrumb/Badge showing `Category > Subject > Chapter` and card index (e.g., `Question 1 of 15`).
  * The MCQ Question text.
  * 4 selectable option buttons (`A`, `B`, `C`, `D`).
  * A **"Flip for Answer & Explanation"** button.
* **FR-3.2 (Answer Selection & Color Feedback):**
  * When the exam taker clicks an option:
    * If **Correct**: The selected option turns **Green** (`#16A34A` / light green background with green border and checkmark icon).
    * If **Incorrect**: The selected option turns **Red** (`#DC2626` / light red background with red border and cross icon).
  * Once an option is selected for a question in the current session, lock the options for that card (preventing double-counting in stats) until the session is reset.
* **FR-3.3 (Card Flip & Back View):**
  * Clicking **"Flip Card"** (or clicking a designated flip trigger after answering) performs a smooth 3D Y-axis rotation (`rotateY(180deg)`).
  * The **Back of the Card** reveals:
    * The **Correct Answer** clearly highlighted.
    * The **Full Explanation** (including option-wise breakdown from the PDF).
    * A **"Flip Back to Question"** button and a **"Next Question $\rightarrow$"** button.
* **FR-3.4 (Card Navigation):** Provide **Previous** and **Next** buttons (plus optional keyboard shortcuts: `Left/Right` arrows to navigate, `Space` to flip) to step through MCQs one after the other.

### 5.4 Global Keyword Search
* **FR-4.1:** Provide a prominent **Search Bar** at the top control panel.
* **FR-4.2:** Typing any keyword (e.g., *"Prismatic Compass"*, *"INSAS"*, *"Kargil"*, *"BASS"*, *"DGCA"*) searches across **all** questions, options, and explanations parsed from `PES.pdf`.
* **FR-4.3:** Display the count of matching cards (e.g., *"Showing 18 matching flashcards for 'INSAS'"*) and load them directly into the interactive flip-card viewer. Clearing the search bar restores the currently selected Chapter deck.

### 5.5 Live Session Analytics & Reset
* **FR-5.1 (Scoreboard / Metrics Bar):** Continuously display three live counters for the active session:
  * **Attempted:** Total unique questions answered.
  * **Correct:** Total questions answered correctly.
  * **Accuracy %:** Calculated dynamically as:
    $$\text{Accuracy \%} = \begin{cases} 0\% & \text{if Attempted} = 0 \\ \left(\frac{\text{Correct}}{\text{Attempted}}\right) \times 100 & \text{if Attempted} > 0 \end{cases}$$
    *(Displayed rounded to 1 decimal place or nearest whole percent).*
* **FR-5.2 (Reset Button):** A clearly visible **Reset Session** button that:
  * Clears all answered states across cards.
  * Resets `Attempted = 0`, `Correct = 0`, and `Accuracy = 0%`.
  * Returns the user to Card 1 of the current deck (unflipped).

---

## 6. User Experience (UX) & Interface Design

### 6.1 Visual Theme & Aesthetics
* **Design Language:** Disciplined, modern military-academic aesthetic.
* **Color Palette:**
  * **Primary Accent:** Warm Sandstone Gold (`#B45309` / `#D97706`) echoing the 3D logo's outer border and Kakatiya stone arch.
  * **NCC Tri-Color Accents:** Red (`#D32F2F`), Navy (`#1A237E`), Sky Blue (`#0288D1`) used for the **P E S** initials and category badges.
  * **Semantic Feedback:** Success Green (`#16A34A` / `#DCFCE7`), Error Red (`#DC2626` / `#FEE2E2`).
  * **Surface & Background:** Soft off-white/slate canvas (`#F8FAFC`) with crisp white elevated flashcards (`#FFFFFF`) and subtle borders.

### 6.2 Page Layout Wireframe (Top-to-Bottom)
1. **Hero Header:**
   * Centered `10T Logo 3d.jpeg` (height ~96px–120px, crisp aspect ratio).
   * Centered Title: **P**adhiOrugallu **E**xam **S**imulator (large, bold, distinct colors on P, E, S).
   * Subtitle: *"NCC Certificate & Selection Exam Practice Portal — PI & ANO Subjects"*.
2. **Stats & Action Bar:**
   * Horizontal pill/card strip displaying: `[ Attempted: 0 ]` | `[ Correct: 0 ]` | `[ Accuracy: 0% ]` alongside the `[ ↻ Reset Session ]` button.
3. **Filter & Search Control Panel:**
   * **Search Input:** Full-width or prominent search bar (`Search any keyword across PI & ANO syllabus...`) with clear (`×`) button.
   * **Cascading Selectors (3-column grid on desktop, stacked on mobile):**
     1. `[ PI Subjects | ANO Subjects ]` Toggle
     2. `[ Select Subject ▾ ]` Dropdown
     3. `[ Select Chapter ▾ ]` Dropdown
4. **Main Flashcard Stage (Centered, Max-Width ~760px):**
   * Progress bar & counter (`Card 1 / 15`).
   * **3D Flip Card Container** (Front: Question + 4 MCQ options; Back: Correct Answer + Detailed Explanation).
   * **Navigation Controls:** `[ ← Previous ]` `[ 🔄 Flip Card ]` `[ Next → ]`.

### 6.3 User Flow
1. Cadet opens the portal $\rightarrow$ sees the 3D logo, **P**adhiOrugallu **E**xam **S**imulator title, and default first PI subject/chapter loaded.
2. Cadet toggles **PI** or **ANO** $\rightarrow$ picks a **Subject** $\rightarrow$ picks a **Chapter** (or types a keyword in the **Search Bar**).
3. Cadet reads Question 1 on the card front and clicks an option.
4. Option turns **Green** (correct) or **Red** (wrong); **Attempted**, **Correct**, and **Accuracy %** update instantly.
5. Cadet clicks **Flip Card** $\rightarrow$ card smoothly flips in 3D to reveal the **Correct Answer** and full **Explanation**.
6. Cadet clicks **Next $\rightarrow$** to move to Question 2 (auto-resets card face to Front).
7. Cadet clicks **Reset Session** at any time to restart practice from zero.

---

## 7. Technical & Non-Functional Requirements (Antigravity Build Guide)

### 7.1 Recommended Tech Stack
* **Frontend Framework:** React (Vite) + Tailwind CSS (ideal for rapid component building in Antigravity, smooth 3D CSS transforms, and responsive utilities).
* **Icons:** `lucide-react` (for clean checkmarks, crosses, flip arrows, search, and reset icons).
* **Data Pipeline:** Python script (using `pypdf` or `pymupdf` / `pdfplumber`) executed once in Antigravity to extract, clean, and validate all MCQs from `PES.pdf` into `/public/data/questions.json`.
* **Assets:** Place `10T Logo 3d.jpeg` in `/public/assets/logo.jpeg`.

### 7.2 Performance & Reliability
* **Client-Side Search Indexing:** Pre-compute lowercase searchable strings per question on load so keyword search remains instantaneous across all 791 pages of content.
* **State Persistence (Optional Enhancement):** Optionally store session stats in `localStorage` so accidental page reloads do not lose progress, while the **Reset** button cleanly wipes `localStorage`.
* **Accessibility:** All option buttons, dropdowns, and flip controls must support keyboard focus and clear color-contrast ratios (WCAG AA), pairing Green/Red feedback with explicit icons (`✓` / `✗`) for color-blind accessibility.

---

## 8. Implementation Milestones for Antigravity

| Phase | Milestone | Key Deliverables |
| :--- | :--- | :--- |
| **Phase 1** | **Data Extraction & Validation** | Python parser converts `PES.pdf` into structured `questions.json`; verify all PI & ANO subjects, chapters, 4 options, correct answers, and explanations. |
| **Phase 2** | **Project Setup & Branding** | Initialize Vite + React + Tailwind project; integrate `10T Logo 3d.jpeg` centered above the tri-colored **P**adhiOrugallu **E**xam **S**imulator header. |
| **Phase 3** | **Navigation & Search Engine** | Implement PI/ANO toggle, cascading Subject $\rightarrow$ Chapter dropdowns, and global keyword search bar. |
| **Phase 4** | **3D Flip Card & Quiz Logic** | Build 3D flip-card component, Green/Red instant answer validation, back-side explanation view, and Next/Previous navigation. |
| **Phase 5** | **Analytics, Reset & Polish** | Wire live Attempted / Correct / Accuracy % scoreboard, Reset Session button, mobile responsiveness, and end-to-end QA testing. |