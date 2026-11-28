# UI/UX Design Brief
## PadhiOrugallu Exam Simulator (PES)

**Version:** 1.0  
**Companion Documents:** `PRD.md`, `TRD.md`  
**Target Environment:** Antigravity  

---

## 1. Design Vision & Aesthetic Direction

### 1.1 Aesthetic Theme: *"Disciplined Heritage meets Modern EdTech"*
The visual identity of the **PadhiOrugallu Exam Simulator** draws directly from the attached 3D unit emblem (`10T Logo 3d.jpeg`): the historic **Kakatiya Kala Thoranam** (Orugallu heritage) framing the **NCC Tri-Color Shield** (Army Red, Navy Deep Blue, Air Force Sky Blue) and the **10T** insignia.

* **Tone:** Crisp, authoritative, focused, and distraction-free—resembling a modern military training portal rather than a cluttered quiz site.
* **Surface Philosophy:** High-contrast, clean light canvas (`#F8FAFC`) that makes the 3D stone-and-bronze emblem pop naturally, with elevated white flashcards (`#FFFFFF`) that keep cadet focus locked on one question at a time.

---

## 2. Brand Identity & Design Tokens

### 2.1 Logo & Portal Header Specification
* **Logo Asset:** `10T Logo 3d.jpeg`
* **Placement:** Horizontally centered at the very top of the viewport, sitting directly above the portal title with `12px`–`16px` breathing room.
* **Sizing:** Height `96px` on mobile, `116px` on desktop; `object-fit: contain` with a soft natural drop shadow (`drop-shadow(0 8px 16px rgba(15, 23, 42, 0.12))`) to complement its 3D bas-relief look.
* **Portal Title Styling:** **P**adhiOrugallu **E**xam **S**imulator
  * **P** $\rightarrow$ `#D32F2F` (NCC Army Red)
  * **E** $\rightarrow$ `#1A237E` (NCC Navy Deep Blue)
  * **S** $\rightarrow$ `#0288D1` (NCC Air Force Sky Blue)
  * **Remaining Letters:** `#0F172A` (Deep Slate)
  * **Font Weight:** `800` (ExtraBold) for **P**, **E**, **S** (with subtle `+2px` visual lift or crisp tracking); `700` (Bold) for the remaining letters.

### 2.2 Color Palette Tokens

| Token Role | Hex Code | Tailwind Equivalent | Usage |
| :--- | :--- | :--- | :--- |
| **Brand Red (`P`)** | `#D32F2F` | `red-700` | Initial **P**, Army/PI accent badges |
| **Brand Navy (`E`)** | `#1A237E` | `indigo-900` | Initial **E**, primary active buttons, headers |
| **Brand Sky (`S`)** | `#0288D1` | `sky-600` | Initial **S**, ANO accent badges, focus rings |
| **Heritage Bronze** | `#B45309` | `amber-700` | Subtle top accent bar / border echo of logo frame |
| **Canvas Background** | `#F8FAFC` | `slate-50` | Main page background |
| **Card Surface** | `#FFFFFF` | `white` | Flashcard front/back, control bar containers |
| **Card Border** | `#E2E8F0` | `slate-200` | Clean 1px structural borders |
| **Primary Text** | `#0F172A` | `slate-900` | Question stems, headings |
| **Secondary Text** | `#475569` | `slate-600` | Subtitles, breadcrumbs, explanations |
| **Correct Fill** | `#DCFCE7` | `green-100` | Selected right option background |
| **Correct Border/Text** | `#15803D` | `green-700` | Selected right option border, icon & text |
| **Wrong Fill** | `#FEE2E2` | `red-100` | Selected wrong option background |
| **Wrong Border/Text** | `#B91C1C` | `red-700` | Selected wrong option border, icon & text |

### 2.3 Typography Scale
* **Primary Font Family:** `Inter` or `Plus Jakarta Sans` (Google Fonts) for crisp legibility on long technical explanations.
* **Monospace Accent:** `JetBrains Mono` or `tabular-nums` for numerical counters (`Attempted`, `Correct`, `Accuracy %`, and `Card 01 / 15`) so digits never jitter when updating.

| Element | Mobile Size | Desktop Size | Weight | Line Height |
| :--- | :--- | :--- | :--- | :--- |
| **Portal Title** | `24px` | `36px` | `700` / `800` | `1.2` |
| **Subtitle** | `13px` | `15px` | `500` | `1.4` |
| **Question Stem** | `17px` | `20px` | `600` | `1.5` |
| **MCQ Option Text** | `15px` | `16px` | `500` | `1.45` |
| **Explanation Body** | `14px` | `15px` | `400` | `1.65` |
| **KPI Metric Value** | `18px` | `22px` | `700` | `1.1` |

---

## 3. Information Architecture & Page Layout

### 3.1 Desktop Layout Wireframe (`>= 1024px`, Centered `max-w-4xl`)

```text
+-------------------------------------------------------------------------+
|                            [ 10T 3D LOGO ]                              |
|                     PadhiOrugallu Exam Simulator                        |
|            NCC Certificate & Selection Exam Practice Portal             |
+-------------------------------------------------------------------------+
|  [ Attempted: 12 ]  [ Correct: 10 ]  [ Accuracy: 83.3% ]   [ ↻ Reset ]  |
+-------------------------------------------------------------------------+
|  [ 🔍 Search any keyword across PI & ANO syllabus...              (×) ] |
|  +-------------------+  +----------------------+  +-------------------+ |
|  | (●) PI  | ( ) ANO |  | Subject: Map Reading▾|  | Chapter: MR-I... ▾| |
|  +-------------------+  +----------------------+  +-------------------+ |
+-------------------------------------------------------------------------+
|  PI • Map Reading • Chapter MR-I                   Question 01 of 15    |
|  [========>---------------------------------------------------------]   |
|                                                                         |
|  +-------------------------------------------------------------------+  |
|  |                                                                   |  |
|  |   Q1. Map that represents boundaries of state & countries is?     |  |
|  |                                                                   |  |
|  |   [ A ]  Political map                                      (✓)   |  |  <-- Green on right
|  |   [ B ]  Statistical maps                                         |  |
|  |   [ C ]  Geographical maps                                        |  |
|  |   [ D ]  Relief maps                                              |  |
|  |                                                                   |  |
|  |              [ 🔄 Flip Card for Answer & Explanation ]            |  |
|  +-------------------------------------------------------------------+  |
|                                                                         |
|       [ ← Previous ]         Card 1 of 15            [ Next → ]         |
+-------------------------------------------------------------------------+
```

### 3.2 Mobile Layout Wireframe (`< 640px`)
* **Compact Hero:** Logo (`80px`), stacked title with clear **P E S** coloring.
* **2x2 or Compact Horizontal Stats Strip:** `Attempted`, `Correct`, `Accuracy %` in a 3-column mini-bar, with `Reset` as a clean icon+text button right beside or directly above the controls.
* **Stacked Controls:** Full-width Search Bar $\rightarrow$ Full-width `PI / ANO` Segmented Toggle $\rightarrow$ Subject Dropdown $\rightarrow$ Chapter Dropdown.
* **Thumb-Friendly Flashcard:** Full-width (`16px` horizontal padding), option buttons with minimum `48px` height and generous `12px` vertical spacing to prevent accidental mis-taps.
* **Sticky Bottom Navigation Bar (Optional Mobile Polish):** `[ ← Prev ]` `[ 🔄 Flip ]` `[ Next → ]` comfortably reachable by thumb.

---

## 4. Component-Level UX & Micro-Interactions

### 4.1 Live Analytics Bar (`StatsBar`)
* **Visual Hierarchy:** Three crisp metric pills:
  * **Attempted:** Neutral Slate badge (`#334155`).
  * **Correct:** Soft Emerald accent (`#15803D`).
  * **Accuracy %:** Dynamic color coding:
    * `>= 75%` $\rightarrow$ Green (`#15803D`)
    * `50% – 74.9%` $\rightarrow$ Amber (`#B45309`)
    * `< 50%` (when `Attempted > 0`) $\rightarrow$ Red (`#B91C1C`)
* **Reset Session Button:** Styled as a subtle outline button (`border-slate-300 hover:border-red-400 hover:text-red-600`) with a rotating counter-clockwise icon on hover. Clicking it immediately resets counters to `0 / 0 / 0%` and shows a brief, non-intrusive toast confirmation (*"Session reset"*).

### 4.2 Cascading Navigation & Global Search (`FilterSearchBar`)
* **PI vs. ANO Toggle:** Segmented pill switch with smooth sliding active indicator (`PI Subjects` highlighted in Navy `#1A237E`, `ANO Subjects` highlighted in Sky `#0288D1`).
* **Pull-Down Menus:** Clear labels (`Subject`, `Chapter`) above custom-styled `<select>` elements showing question counts inside chapter options (e.g., `Chapter MR-I: Introduction to Maps (13 Qs)`).
* **Search Mode Transition:**
  * Typing in the search bar displays a subtle blue info strip: *"Found 24 flashcards matching 'INSAS' across all subjects — [Clear Search]"*.
  * While search is active, dropdowns visually dim (`opacity-50`) to signal that global search results are currently driving the card deck; interacting with any dropdown automatically clears the search and switches to that chapter.

### 4.3 3D Flip Card (`FlipCard`)
* **Motion Spec:**
  * 3D perspective (`1000px`), smooth `500ms` cubic-bezier (`cubic-bezier(0.4, 0, 0.2, 1)`) Y-axis flip.
  * Slight elevation shadow lift during hover/interaction (`shadow-md` $\rightarrow$ `shadow-lg`).
* **Front Face — Option States:**
  1. **Default:** White card button, `1px solid #CBD5E1`, circular letter badge (`A`, `B`, `C`, `D`).
  2. **Hover (Unanswered):** Soft slate-blue tint (`#F1F5F9`), border `#1A237E`, pointer cursor.
  3. **Selected — Correct:** Smooth fade into `#DCFCE7` background, `2px solid #16A34A` border, green `✓` badge on the right, subtle scale pulse (`1.01`).
  4. **Selected — Wrong:** Smooth fade into `#FEE2E2` background, `2px solid #DC2626` border, red `✗` badge on the right, gentle horizontal shake (`±4px`, `250ms`) to reinforce feedback.
  5. **Post-Selection Prompt:** Once an option is clicked, subtly highlight the **"Flip Card for Answer & Explanation"** button so the cadet's eye naturally moves to reveal the explanation.
* **Back Face — Answer & Explanation Reveal:**
  * **Header Strip:** Shows whether the cadet got it right (`✓ Correct!`), wrong (`✗ Incorrect`), or peeked without answering (`Answer Reveal`).
  * **Correct Answer Box:** Prominent green-tinted callout card displaying the exact correct option text.
  * **Explanation Section:** Cleanly formatted text with distinct visual separation for option-wise breakdowns (`(a)`, `(b)`, `(c)`, `(d)` rendered on separate paragraphs/bullets for easy scanning). Scrollable internally if long, with a subtle bottom fade gradient indicating scrollability.
  * **Footer Actions:** `[ ↻ Back to Question ]` on the left, `[ Next Question → ]` primary Navy button on the right.

---

## 5. Edge Cases & Empty States

1. **No Search Results Found:**
   * Display a friendly centered card inside the flashcard stage with a magnifying glass icon, *"No questions matched '[query]'"*, a tip to try shorter keywords (e.g., *"Compass"*, *"Kargil"*, *"DGCA"*), and a prominent **"Clear Search & Return to Chapter"** button.
2. **End of Chapter Reached:**
   * On the last card of a chapter, the `Next →` button changes to a celebratory **"Chapter Complete — View Summary"** or **"Restart Chapter"** action showing the chapter's score breakdown and a quick button to jump to the next chapter.
3. **Long Chapter Titles / Long Options:**
   * Dropdown text truncates gracefully with ellipsis (`text-ellipsis`) while the full chapter name wraps cleanly inside the flashcard metadata header.
   * Option buttons grow vertically to accommodate multi-line answers without overlapping badges.

---

## 6. Accessibility & Usability Checklist

* **WCAG 2.1 AA Contrast:** All text/background pairs maintain a minimum `4.5:1` contrast ratio.
* **Color-Blind Friendly Validation:** Green/Red answer feedback is always paired with explicit `✓` / `✗` icons and text labels (*Correct* / *Incorrect*).
* **Keyboard-First Power Study:**
  * `A`/`B`/`C`/`D` or `1`/`2`/`3`/`4` $\rightarrow$ Select MCQ option.
  * `Space` $\rightarrow$ Flip flashcard.
  * `←` / `→` $\rightarrow$ Previous / Next flashcard.
  * `/` $\rightarrow$ Focus global search bar.
  * *Display a subtle, collapsible keyboard-shortcut hint bar on desktop screens below the card.*