# Backend Schema & API Specification

## PadhiOrugallu Exam Simulator (PES)

**Version:** 1.0  
**Date:** November 26, 2026  
**Companion Documents:** `PRD.md`, `TRD.md`, `UI_UX_Brief.md`  
**Target Stack:** PostgreSQL (or Supabase / SQLite) + Node.js / FastAPI REST API

---

## 1. Backend Architecture Overview

While PES can run as a static JSON SPA for an offline MVP, this backend schema enables a **full-stack, scalable architecture** supporting:
1. **Structured Curriculum Storage:** Normalized 3-tier hierarchy (`Category` $\rightarrow$ `Subject` $\rightarrow$ `Chapter` $\rightarrow$ `Question`) ingested from `PES.pdf`.
2. **Server-Side Full-Text Search:** Native PostgreSQL `tsvector` + `GIN` indexing to search any keyword across all 791 pages of questions, options, and explanations in $<20\text{ ms}$.
3. **Session & Analytics Persistence:** Tracks `Attempted`, `Correct`, and `Accuracy %` per exam taker session with one-click session resets.
4. **Future Extensibility:** Easily supports cadet logins, leaderboards, or admin uploads of updated NCC syllabus PDFs without schema rewrites.

---

## 2. Entity-Relationship Diagram (ERD)

```text
+------------------+       +------------------+       +------------------+
|    categories    |       |     subjects     |       |     chapters     |
+------------------+       +------------------+       +------------------+
| PK id (VARCHAR)  |1     *| PK id (SERIAL)   |1     *| PK id (SERIAL)   |
|    name          |------>| FK category_id   |------>| FK subject_id    |
|    display_order |       |    name          |       |    code          |
+------------------+       |    display_order |       |    title         |
                           +------------------+       |    display_order |
                                                      +------------------+
                                                               | 1
                                                               |
                                                               v *
+-------------------+      +-------------------+      +------------------+
| practice_sessions |      | session_attempts  |      |    questions     |
+-------------------+      +-------------------+      +------------------+
| PK id (UUID)      |1    *| PK id (BIGSERIAL) |*    1| PK id (VARCHAR)  |
|    cadet_label    |----->| FK session_id     |<-----| FK chapter_id    |
|    attempted_cnt  |      | FK question_id    |      |    question_num  |
|    correct_cnt    |      |    selected_index |      |    question_text |
|    created_at     |      |    is_correct     |      |    options_json  |
|    reset_at       |      |    answered_at    |      |    correct_index |
+-------------------+      +-------------------+      |    correct_text  |
                                                      |    explanation   |
                                                      |    search_vector |
                                                      +------------------+
```

---

## 3. PostgreSQL Database Schema (DDL)

Save as `database/schema.sql` and run against PostgreSQL 15+ (or Supabase).

```sql
-- Enable UUID extension for anonymous or authenticated practice sessions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. CATEGORIES (PI vs. ANO)
-- ============================================================================
CREATE TABLE categories (
    id VARCHAR(10) PRIMARY KEY,              -- 'PI' or 'ANO'
    name VARCHAR(100) NOT NULL UNIQUE,       -- 'PI Subjects', 'ANO Subjects'
    description TEXT,
    display_order SMALLINT NOT NULL DEFAULT 1
);

INSERT INTO categories (id, name, description, display_order) VALUES
('PI',  'PI Subjects',  'Subjects taught by Permanent Instructional (PI) Staff', 1),
('ANO', 'ANO Subjects', 'Subjects taught by Associate NCC Officers (ANO)', 2);

-- ============================================================================
-- 2. SUBJECTS (Cascading Dropdown Level 1)
-- ============================================================================
CREATE TABLE subjects (
    id SERIAL PRIMARY KEY,
    category_id VARCHAR(10) NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    slug VARCHAR(150) NOT NULL UNIQUE,
    display_order SMALLINT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (category_id, name)
);

CREATE INDEX idx_subjects_category ON subjects(category_id, display_order);

-- ============================================================================
-- 3. CHAPTERS (Cascading Dropdown Level 2)
-- ============================================================================
CREATE TABLE chapters (
    id SERIAL PRIMARY KEY,
    subject_id INT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    code VARCHAR(30),                        -- e.g., 'MR-I', 'FCBC-II', 'WT-I', 'SUPP'
    title VARCHAR(255) NOT NULL,             -- e.g., 'Introduction to Maps & Scales'
    is_supplementary BOOLEAN NOT NULL DEFAULT FALSE,
    display_order SMALLINT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (subject_id, title)
);

CREATE INDEX idx_chapters_subject ON chapters(subject_id, display_order);

-- ============================================================================
-- 4. QUESTIONS (MCQs & Flip-Card Data)
-- ============================================================================
CREATE TABLE questions (
    id VARCHAR(40) PRIMARY KEY,              -- e.g., 'PI-MR-01-Q01'
    chapter_id INT NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    question_num INT NOT NULL,               -- Order within chapter
    question_text TEXT NOT NULL,
    options JSONB NOT NULL,                  -- Ordered array: ["Opt A", "Opt B", "Opt C", "Opt D"]
    correct_index SMALLINT NOT NULL CHECK (correct_index >= 0),
    correct_answer_text TEXT NOT NULL,       -- Explicit display text for card back
    explanation TEXT NOT NULL,               -- Full option-wise explanation from PES.pdf
    source_page INT,                         -- Reference page in PES.pdf (1..791)
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Auto-maintained Full-Text Search Vector across Question, Options, and Explanation
    search_vector TSVECTOR GENERATED ALWAYS AS (
        setweight(to_tsvector('english', coalesce(question_text, '')), 'A') ||
        setweight(to_tsvector('english', coalesce(options::text, '')), 'B') ||
        setweight(to_tsvector('english', coalesce(explanation, '')), 'C')
    ) STORED
);

CREATE INDEX idx_questions_chapter ON questions(chapter_id, question_num);
CREATE INDEX idx_questions_search_gin ON questions USING GIN (search_vector);

-- ============================================================================
-- 5. PRACTICE SESSIONS (Live Scoreboard & Reset Support)
-- ============================================================================
CREATE TABLE practice_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cadet_label VARCHAR(100),                -- Optional cadet name / regimental no.
    attempted_count INT NOT NULL DEFAULT 0,
    correct_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_reset_at TIMESTAMPTZ
);

-- ============================================================================
-- 6. SESSION ATTEMPTS (Individual Card Answers)
-- ============================================================================
CREATE TABLE session_attempts (
    id BIGSERIAL PRIMARY KEY,
    session_id UUID NOT NULL REFERENCES practice_sessions(id) ON DELETE CASCADE,
    question_id VARCHAR(40) NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    selected_index SMALLINT NOT NULL CHECK (selected_index >= 0),
    is_correct BOOLEAN NOT NULL,
    answered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Prevent double-counting the same question within one session
    UNIQUE (session_id, question_id)
);

CREATE INDEX idx_attempts_session ON session_attempts(session_id);
```

---

## 4. Prisma Schema (For Node.js / TypeScript Backends)

If scaffolding the backend in Antigravity with **Prisma ORM**, save as `prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Category {
  id           String    @id @db.VarChar(10)
  name         String    @unique @db.VarChar(100)
  description  String?
  displayOrder Int       @default(1) @map("display_order")
  subjects     Subject[]

  @@map("categories")
}

model Subject {
  id           Int       @id @default(autoincrement())
  categoryId   String    @map("category_id") @db.VarChar(10)
  name         String    @db.VarChar(150)
  slug         String    @unique @db.VarChar(150)
  displayOrder Int       @default(1) @map("display_order")
  category     Category  @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  chapters     Chapter[]

  @@unique([categoryId, name])
  @@map("subjects")
}

model Chapter {
  id              Int        @id @default(autoincrement())
  subjectId       Int        @map("subject_id")
  code            String?    @db.VarChar(30)
  title           String     @db.VarChar(255)
  isSupplementary Boolean    @default(false) @map("is_supplementary")
  displayOrder    Int        @default(1) @map("display_order")
  subject         Subject    @relation(fields: [subjectId], references: [id], onDelete: Cascade)
  questions       Question[]

  @@unique([subjectId, title])
  @@map("chapters")
}

model Question {
  id                String           @id @db.VarChar(40)
  chapterId         Int              @map("chapter_id")
  questionNum       Int              @map("question_num")
  questionText      String           @map("question_text")
  options           Json
  correctIndex      Int              @map("correct_index")
  correctAnswerText String           @map("correct_answer_text")
  explanation       String
  sourcePage        Int?             @map("source_page")
  chapter           Chapter          @relation(fields: [chapterId], references: [id], onDelete: Cascade)
  attempts          SessionAttempt[]

  @@map("questions")
}

model PracticeSession {
  id             String           @id @default(uuid()) @db.Uuid
  cadetLabel     String?          @map("cadet_label") @db.VarChar(100)
  attemptedCount Int              @default(0) @map("attempted_count")
  correctCount   Int              @default(0) @map("correct_count")
  createdAt      DateTime         @default(now()) @map("created_at")
  updatedAt      DateTime         @updatedAt @map("updated_at")
  lastResetAt    DateTime?        @map("last_reset_at")
  attempts       SessionAttempt[]

  @@map("practice_sessions")
}

model SessionAttempt {
  id            BigInt          @id @default(autoincrement())
  sessionId     String          @map("session_id") @db.Uuid
  questionId    String          @map("question_id") @db.VarChar(40)
  selectedIndex Int             @map("selected_index")
  isCorrect     Boolean         @map("is_correct")
  answeredAt    DateTime        @default(now()) @map("answered_at")
  session       PracticeSession @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  question      Question        @relation(fields: [questionId], references: [id], onDelete: Cascade)

  @@unique([sessionId, questionId])
  @@map("session_attempts")
}
```

---

## 5. REST API Contract

Base URL: `/api/v1`

### 5.1 Fetch Cascading Syllabus Hierarchy
* **Endpoint:** `GET /api/v1/hierarchy`
* **Purpose:** Populates the **PI / ANO** toggle, **Subject** pull-down, and **Chapter** pull-down in a single lightweight request (cacheable via `Cache-Control: public, max-age=3600`).
* **Response (`200 OK`):**
```json
{
  "categories": [
    {
      "id": "PI",
      "name": "PI Subjects",
      "subjects": [
        {
          "id": 1,
          "name": "Map Reading",
          "chapters": [
            {
              "id": 101,
              "code": "MR-I",
              "title": "Introduction to Maps and Conventional Signs, Scales & Grid Systems",
              "questionCount": 13
            }
          ]
        }
      ]
    }
  ]
}
```

### 5.2 Fetch Chapter Flashcards
* **Endpoint:** `GET /api/v1/chapters/:chapterId/questions`
* **Purpose:** Returns all MCQs for the selected chapter in sequence for the 3D flip-card deck.
* **Response (`200 OK`):**
```json
{
  "chapterId": 101,
  "chapterTitle": "Chapter MR-I: Introduction to Maps...",
  "total": 13,
  "questions": [
    {
      "id": "PI-MR-01-Q01",
      "questionNum": 1,
      "questionText": "Map that represents boundaries of state & countries is?",
      "options": [
        "Political map",
        "Statistical maps",
        "Geographical maps",
        "Relief maps"
      ],
      "correctIndex": 0,
      "correctAnswerText": "(a) Political map",
      "explanation": "(a) Political maps: Correct. Political maps specifically show administrative boundaries..."
    }
  ]
}
```

### 5.3 Global Keyword Search Across `PES.pdf`
* **Endpoint:** `GET /api/v1/questions/search?q={keyword}&category={optional:PI|ANO}&limit=50`
* **SQL Implementation:** Uses PostgreSQL `websearch_to_tsquery('english', $1)` ranked by `ts_rank(search_vector, query)` with `ILIKE` fallback for short acronyms (e.g., `GRIT`, `BASS`, `UIN`, `RTH`).
* **Response (`200 OK`):**
```json
{
  "query": "INSAS",
  "totalMatches": 12,
  "results": [
    {
      "id": "PI-MWE-01-Q03",
      "category": "PI",
      "subject": "Military Weapons and Equipment",
      "chapter": "Chapter MWE-I: Organisation of an Infantry Battalion and its Weapons",
      "questionText": "What is the effective range of 5.56 mm INSAS Rifle?",
      "options": ["300 m", "400 m", "500 m", "800 m"],
      "correctIndex": 1,
      "correctAnswerText": "(b) 400 m",
      "explanation": "(b) 400 m: Correct. The 5.56 mm INSAS Rifle has an official effective range of 400 meters."
    }
  ]
}
```

### 5.4 Create Practice Session
* **Endpoint:** `POST /api/v1/sessions`
* **Request Body:** `{ "cadetLabel": "optional-name" }`
* **Response (`201 Created`):**
```json
{
  "sessionId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "stats": {
    "attempted": 0,
    "correct": 0,
    "accuracy": 0.0
  }
}
```

### 5.5 Submit an Answer & Update Live Stats
* **Endpoint:** `POST /api/v1/sessions/:sessionId/attempts`
* **Request Body:**
```json
{
  "questionId": "PI-MR-01-Q01",
  "selectedIndex": 0
}
```
* **Server Logic (Transactional):**
  1. Look up `questions.correct_index` for `questionId`.
  2. Insert into `session_attempts` (`ON CONFLICT (session_id, question_id) DO NOTHING` to prevent duplicate scoring).
  3. Increment `attempted_count` (and `correct_count` if `selectedIndex === correct_index`) on `practice_sessions`.
  4. Compute `accuracy = attempted === 0 ? 0 : Math.round((correct / attempted) * 1000) / 10`.
* **Response (`200 OK`):**
```json
{
  "questionId": "PI-MR-01-Q01",
  "selectedIndex": 0,
  "isCorrect": true,
  "correctIndex": 0,
  "correctAnswerText": "(a) Political map",
  "explanation": "(a) Political maps: Correct...",
  "stats": {
    "attempted": 1,
    "correct": 1,
    "accuracy": 100.0
  }
}
```

### 5.6 Reset Session
* **Endpoint:** `POST /api/v1/sessions/:sessionId/reset`
* **Server Logic (Transactional):**
  1. `DELETE FROM session_attempts WHERE session_id = $1;`
  2. `UPDATE practice_sessions SET attempted_count = 0, correct_count = 0, last_reset_at = NOW() WHERE id = $1;`
* **Response (`200 OK`):**
```json
{
  "sessionId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "message": "Session reset successfully",
  "stats": {
    "attempted": 0,
    "correct": 0,
    "accuracy": 0.0
  }
}
```

---

## 6. Database Seeding & Security Notes

1. **Seeding Pipeline:** Run `scripts/extract_pes_pdf.py` to generate `public/data/questions.json`, then execute a idempotent seed script (`scripts/seed_db.ts` or `scripts/seed_db.py`) using `UPSERT` (`ON CONFLICT DO UPDATE`) so re-running the parser after fixing a PDF typo updates records cleanly without breaking foreign keys.
2. **Input Validation:** Validate all request payloads with **Zod** (Node.js) or **Pydantic** (FastAPI). Enforce max search query length (`100` chars) to prevent expensive full-text queries.
3. **Rate Limiting & CORS:** Apply standard API rate limiting (`120 req/min` per IP) and restrict CORS origins to the deployed PadhiOrugallu Exam Simulator frontend domain.