# Project Flow Document

## PadhiOrugallu Exam Simulator (PES)

**Version:** 1.0  
**Date:** November 26, 2026  
**Companion Documents:** `PRD.md`, `TRD.md`, `UI_UX_Brief.md`, `Backend_Schema.md`, `Implementation_Plan.md`

---

## 1. Overview & Role Hierarchy (RBAC)

The **PadhiOrugallu Exam Simulator (PES)** serves three distinct user tiers aligned with the real-world **National Cadet Corps (NCC)** unit training structure:

1. **Super Admin (Unit HQ / Portal Owner):** Full system control over branding, master syllabus ingestion (`PES.pdf`), Admin account provisioning, global analytics, and system settings.
2. **Admin (PI Staff & ANOs):** Content and curriculum managers scoped to **PI Subjects** or **ANO Subjects**. They maintain subjects, chapters, MCQs, answer keys, and explanations, and review cadet-reported errors.
3. **User (NCC Cadet / Exam Taker):** Primary learner who accesses the interactive 3D flashcard simulator to practice PI and ANO subjects, search keywords across the syllabus, track live accuracy, and reset sessions.

### Role-Based Access Control (RBAC) Matrix

| Capability / Module | Super Admin | Admin (PI / ANO) | User (NCC Cadet) |
| :--- | :---: | :---: | :---: |
| **Access 3D Flashcard Simulator & Global Search** | Yes | Yes | Yes |
| **Track Live Session Stats & Reset Session** | Yes | Yes | Yes |
| **Report Typo / Answer Key Issue on a Card** | Yes | Yes | Yes |
| **Create / Edit / Delete MCQs & Explanations** | Yes (All) | Yes (Assigned Scope) | No |
| **Manage Subjects & Chapters** | Yes (All) | Yes (Assigned Scope) | No |
| **Bulk Upload / Parse Master PDF (`PES.pdf`)** | Yes | Request / Draft Only | No |
| **Create / Suspend / Delete Admin Accounts** | Yes | No | No |
| **Configure Portal Branding (Logo, P-E-S Theme)** | Yes | No | No |
| **View Unit-Wide Analytics & Audit Logs** | Yes | View Own Subjects Only | Own Session Only |

---

## 2. High-Level End-to-End System Flow

```text
+-----------------------------------------------------------------------------+
|                        SUPER ADMIN (Unit HQ / Owner)                        |
|  [Portal Config & Branding]   [Manage Admins]   [Master PDF Upload & Sync]  |
+--------------------------------------+--------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------+
|                         ADMIN (PI Staff & ANOs)                             |
|   [Manage PI / ANO Subjects & Chapters]   [CRUD MCQs & Fix Answer Keys]     |
|   [Resolve Cadet Error Reports]           [Monitor Chapter Readiness]       |
+--------------------------------------+--------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------+
|                  PUBLISHED QUESTION BANK (JSON / PostgreSQL)                |
|        [Category: PI / ANO] -> [Subjects] -> [Chapters] -> [MCQs]           |
+--------------------------------------+--------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------+
|                         USER (NCC Cadet / Exam Taker)                       |
|  [3D Logo & P-E-S Header] -> [PI/ANO -> Subject -> Chapter OR Search Bar]   |
|  [Select Option -> Green/Red] -> [3D Flip -> Answer & Explanation]          |
|  [Live Attempted / Correct / Accuracy %] -> [Reset Session]                 |
+-----------------------------------------------------------------------------+
```

---

## 3. Super Admin Flow

### 3.1 Narrative Journey

1. **Secure Login:** Super Admin navigates to `/admin/login` and authenticates with credentials (with optional 2FA/OTP).
2. **Executive Dashboard:** Lands on the Super Admin Control Center displaying:
   * Total Categories (`PI`, `ANO`), Subjects, Chapters, and active MCQs.
   * Active Admin accounts (PI Staff & ANOs) and pending question error reports.
   * Aggregate practice volume and overall cadet accuracy trends.
3. **Admin Provisioning & Role Assignment:**
   * Navigates to **User & Role Management**.
   * Creates new Admin accounts for PI Staff (scoped to `PI` subjects) or ANOs (scoped to `ANO` subjects), or grants cross-category privileges.
   * Can suspend, reset passwords, or revoke Admin access at any time.
4. **Master Syllabus PDF Ingestion (`PES.pdf`):**
   * Navigates to **Bulk Import / ETL Manager**.
   * Uploads an updated syllabus PDF or validated `questions.json`.
   * System runs automated schema validation (checking 4 options, valid `correctIndex`, and non-empty explanations).
   * Super Admin reviews the **Extraction Diff Summary** (new chapters added, updated questions, flagged anomalies) and clicks **Approve & Publish Live**.
5. **Portal Branding & System Configuration:**
   * Updates the centered 3D emblem (`10T Logo 3d.jpeg`), verifies the tri-colored **P**adhiOrugallu **E**xam **S**imulator title configuration, toggles maintenance mode, or triggers a database/JSON backup.
6. **Audit & Governance:**
   * Reviews immutable **Audit Logs** tracking every Admin edit, deletion, or bulk publish event, with the ability to roll back to a previous dataset snapshot.

### 3.2 Super Admin Flowchart

```text
[Start: /admin/login]
         |
         v
[Authenticate Super Admin] --(Invalid)--> [Show Error & Rate Limit]
         |
     (Success)
         v
[Super Admin Dashboard]
    |          |                  |                     |
    v          v                  v                     v
[Manage     [Bulk PDF /        [Branding &          [Global Analytics
 Admins]     JSON Import]       System Config]       & Audit Logs]
    |          |                  |                     |
    v          v                  v                     v
[Add/Edit/  [Upload PES.pdf]   [Update 3D Logo /    [Inspect Accuracy
 Revoke        |                P-E-S Colors /       by Subject &
 PI & ANO      v                Maintenance Mode]    Admin Activity]
 Admins]    [Run Validator]       |                     |
    |        /          \         v                     v
    |    (Errors)     (Pass)   [Save Settings]      [Export Report /
    |       |            |                           Rollback Version]
    |       v            v
    |   [Review &    [Publish to Live
    |    Fix Logs]    Question Bank]
    |                    |
    +--------------------+------------------> [Logout / End]
```

---

## 4. Admin Flow (PI Staff & ANOs)

### 4.1 Narrative Journey

1. **Scoped Login:** PI Staff or ANO logs in at `/admin/login`. The system detects their assigned scope (`PI` or `ANO`) and filters their workspace accordingly.
2. **Admin Dashboard:** Displays:
   * Assigned Subjects and Chapters with MCQ counts.
   * Queue of **Flagged Questions** (e.g., typo reports or dual-key ambiguities spotted by cadets).
   * Subject-wise accuracy metrics (highlighting chapters where cadets score below $60\%$ so instructors can reinforce those topics during parades).
3. **Subject & Chapter Management:**
   * Select a Subject under their category (e.g., PI Staff selects *Map Reading* or *Weapon Training*; ANO selects *Military History* or *Disaster Management*).
   * Add a new Chapter, rename an existing Chapter, or adjust chapter display order.
4. **MCQ & Flip-Card Editor (CRUD):**
   * Open any Chapter to view its ordered list of MCQs.
   * **Add / Edit Question:** Enter or update the question stem, 4 options (`A`, `B`, `C`, `D`), select the single `Correct Answer`, and write/format the detailed option-wise `Explanation`.
   * **Live Flip-Card Preview:** Preview exactly how the card looks on the front (MCQ) and back (Answer + Explanation) before saving.
   * **Save & Publish:** Immediately updates the question bank (logged in the Super Admin audit trail).
5. **Resolving Cadet Error Reports:**
   * Opens the **Reported Issues** queue (e.g., a cadet flags an OCR typo from `PES.pdf`).
   * Admin edits the question inline, marks the report as **Resolved**, and publishes the fix.

### 4.2 Admin Flowchart

```text
[Start: /admin/login]
         |
         v
[Authenticate Admin (PI / ANO)] --(Invalid)--> [Show Login Error]
         |
     (Success)
         v
[Admin Dashboard (Scoped to PI or ANO)]
    |                         |                          |
    v                         v                          v
[Curriculum Manager]    [Flagged Questions]        [Cadet Performance]
    |                         |                          |
    v                         v                          v
[Select Subject]        [Open Reported Card]       [View Lowest-Accuracy
    |                         |                     Chapters & Topics]
    v                         v                          |
[Select / Add Chapter]  [Inspect Typo / Key]             v
    |                         |                    [Plan Classroom /
    v                         v                     Parade Revision]
[Add / Edit / Delete    [Edit MCQ & Mark
 MCQ & Explanation]      Report Resolved]
    |                         |
    v                         |
[Preview 3D Flip Card]        |
    |                         |
    v                         |
[Save & Update Live Bank] <---+
    |
    v
[Logout / End]
```

---

## 5. User Flow (NCC Cadet / Exam Taker)

### 5.1 Narrative Journey

1. **Landing & Branded Entry:**
   * Cadet opens the **PadhiOrugallu Exam Simulator** web portal (zero friction—no mandatory login required to start practicing immediately).
   * Sees the centered **3D Unit Emblem (`10T Logo 3d.jpeg`)** directly above the portal title **P**adhiOrugallu **E**xam **S**imulator (with **P**, **E**, and **S** in NCC Red, Navy Blue, and Sky Blue).
   * The Live Analytics Bar initializes at `Attempted: 0 | Correct: 0 | Accuracy: 0%` alongside the **Reset Session** button.
2. **Choosing a Study Path (Two Seamless Modes):**
   * **Path A — Structured Chapter Practice (Cascading Pull-Downs):**
     1. Cadet chooses **PI Subjects** or **ANO Subjects**.
     2. Cadet opens the **Subject** pull-down menu (dynamically filtered to the chosen category).
     3. Cadet opens the **Chapter** pull-down menu (dynamically filtered to the chosen subject).
     4. The chapter's MCQ flip-card deck loads starting at **Question 1**.
   * **Path B — Global Keyword Search:**
     1. Cadet types any keyword into the **Search Bar** (e.g., *"INSAS"*, *"Prismatic Compass"*, *"Kargil"*, *"DGCA"*, *"BASS"*).
     2. The portal instantaneously filters all 791 pages of `PES.pdf` content and loads the matching flashcards into the viewer with a match count banner.
     3. Clearing the search bar (`×`) seamlessly returns the cadet to their previously selected Chapter.
3. **Interactive Flashcard Loop (Core Experience):**
   * **Front of Card:** Cadet reads the MCQ and clicks one of the 4 options (`A`, `B`, `C`, or `D`).
   * **Instant Validation:**
     * If **Right:** Selected option turns **Green** (`✓`). `Attempted` increments by $+1$, `Correct` increments by $+1$.
     * If **Wrong:** Selected option turns **Red** (`✗`). `Attempted` increments by $+1$, `Correct` remains unchanged.
     * **Live Accuracy %** recalculates instantly:
       $$\text{Accuracy \%} = \left(\frac{\text{Correct}}{\text{Attempted}}\right) \times 100$$
     * Options on that card lock to preserve accurate scoring.
   * **3D Card Flip:** Cadet clicks **Flip Card** (or presses `Space`). The card rotates smoothly in 3D (`180°`) to reveal the **Correct Answer** and the complete **Explanation** on the back.
   * **Progression:** Cadet clicks **Next →** (or `ArrowRight`) to load the next MCQ (automatically resetting the card to the Front face), or **← Previous** to review an earlier card.
4. **End of Deck & Session Reset:**
   * Upon reaching the final card of a chapter, the cadet views a quick **Chapter Summary** and can either advance to the next chapter or click **Reset Session**.
   * Clicking **Reset Session** at any point clears all answered states, unlocks all options, resets `Attempted: 0`, `Correct: 0`, `Accuracy: 0%`, and returns to Card 1 (unflipped).

### 5.2 User (Cadet) Flowchart

```text
[Start: Open PadhiOrugallu Exam Simulator]
                    |
                    v
[View Centered 3D Logo + Tri-Colored P-E-S Title]
[Live Stats Bar: Attempted: 0 | Correct: 0 | Accuracy: 0%]
                    |
          +---------+---------+
          |                   |
   (Structured Study)   (Keyword Search)
          |                   |
          v                   v
 [Select PI or ANO]    [Type Keyword in Search Bar]
          |                   |
          v                   v
 [Select Subject ▾]    [Filter Entire PES.pdf Bank]
          |                 /              \
          v          (0 Matches)       (>=1 Matches)
 [Select Chapter ▾]       |                  |
          |               v                  |
          |       [Show Empty State          |
          |        + "Clear Search"]         |
          |                                  |
          +----------------+-----------------+
                           |
                           v
              [Load Flashcard Deck: Card 1]
                           |
                           v
             +---> [FRONT OF CARD: Read MCQ]
             |             |
             |             v
             |     [Click Option A / B / C / D]
             |          /                \
             |    (Correct)            (Wrong)
             |        |                   |
             |        v                   v
             |  [Option Turns GREEN] [Option Turns RED]
             |  [Attempted +1,       [Attempted +1]
             |   Correct +1]              |
             |        \                  /
             |         v                v
             |   [Recalculate Accuracy % Live]
             |             |
             |             v
             |     [Click "Flip Card" (3D)]
             |             |
             |             v
             |   [BACK OF CARD: Reveal Correct
             |    Answer + Full Explanation]
             |             |
             |     +-------+-------+
             |     |               |
             | (More Cards)   (Last Card)
             |     |               |
             |     v               v
             |  [Next ->]   [Chapter Complete Summary]
             |     |               |
             +-----+               v
                            [Choose Next Chapter OR
                             Click "Reset Session"]
                                   |
                                   v
                    [Reset Clears All Answers, Sets
                     0 / 0 / 0% & Returns to Card 1]
```

---

## 6. Cross-Role Interaction & Feedback Loop

```text
Cadet spots typo/error on Card ──> Clicks "Report Issue" (Optional)
                                           │
                                           ▼
Admin (PI / ANO) sees item in "Flagged Questions" queue
                                           │
                                           ▼
Admin edits Question / Answer Key / Explanation & Saves
                                           │
                                           ▼
Super Admin Audit Log records change (Timestamp + Admin ID + Diff)
                                           │
                                           ▼
Live Question Bank updates automatically for all Cadets
```

---

## 7. Exception & Edge-Case Flows

| Scenario | Role Affected | System Flow / Handling |
| :--- | :--- | :--- |
| **Unauthorized URL Access** | User / Admin | Navigating to `/admin/*` without a valid session redirects immediately to `/admin/login`. Attempting to edit an ANO subject as a PI-scoped Admin returns `403 Forbidden`. |
| **Search Yields 0 Results** | User | Displays a clean empty-state card (*"No questions found for '[query]'"*) with a one-click **"Clear Search"** button that restores the active chapter. |
| **Cadet Flips Card Before Answering** | User | Allowed for study/revision mode. Back face reveals the correct answer and explanation labeled `"Answer Reveal"`, without altering `Attempted` or `Accuracy %`. |
| **Clicking Option on Already-Answered Card** | User | Options remain locked in their Green/Red state so `Attempted` and `Correct` counts cannot be artificially inflated until **Reset Session** is clicked. |
| **Malformed PDF Upload** | Super Admin | ETL validator halts publication, highlights exact page numbers and broken question IDs, and keeps the previous live dataset untouched. |
| **Offline / Camp Connectivity Loss** | User | In Track A (Static JSON SPA), all chapters, search, flipping, and local session stats continue working seamlessly without internet after initial page load. |