import json
import os
import re
import pymupdf

PDF_PATH = "raw_assets/PES.pdf"
OUT_PATH = "public/data/questions.json"
REPORT_PATH = "scripts/extraction_report.txt"

PREFIX_TO_META = {
    "MR": ("PI", "Map Reading"),
    "FCBC": ("PI", "Field Craft and Battle Craft"),
    "MC": ("PI", "Military Communication"),
    "MWE": ("PI", "Military Weapons and Equipment"),
    "WT": ("PI", "Weapon Training"),
    "D": ("PI", "Drones"),
    "AF": ("PI", "Armed Forces"),
    "OT": ("PI", "Obstacle Training"),
    "NCC": ("ANO", "NCC"),
    "NI": ("ANO", "National Integration"),
    "BCA": ("ANO", "Border and Coastal Areas"),
    "MH": ("ANO", "Military History"),
    "SSCD": ("ANO", "SSCD"),
    "EA": ("ANO", "Environment and General Awareness"),
    "GA": ("ANO", "Environment and General Awareness"),
    "DM": ("ANO", "Disaster Management"),
    "LWN": ("ANO", "Living with Nature"),
    "PMW": ("ANO", "Physical and Mental Wellness"),
    "PDLS": ("ANO", "Personality Development and Leadership"),
}

SUBJECT_ABBR = {
    "Map Reading": "MR",
    "Field Craft and Battle Craft": "FCBC",
    "Military Communication": "MC",
    "Military Weapons and Equipment": "MWE",
    "Weapon Training": "WT",
    "Drones": "DRN",
    "Armed Forces": "AF",
    "Obstacle Training": "OT",
    "NCC": "NCC",
    "National Integration": "NI",
    "Border and Coastal Areas": "BCA",
    "Military History": "MH",
    "SSCD": "SSCD",
    "Environment and General Awareness": "EGA",
    "Disaster Management": "DM",
    "Living with Nature": "LWN",
    "Physical and Mental Wellness": "PMW",
    "Personality Development and Leadership": "PDLS",
}


def clean_text(text: str) -> str:
    text = re.sub(r"(\w)-\n(\w)", r"\1\2", text)
    text = re.sub(r"[ \t]+", " ", text)
    text = text.replace("Feeld Craft", "Field Craft")
    text = text.replace("ext{kg}", "kg").replace("ightarrow", "→")
    text = re.sub(r"\s+", " ", text).strip()
    return text


def clean_multiline(text: str) -> str:
    text = re.sub(r"(\w)-\n(\w)", r"\1\2", text)
    lines = [re.sub(r"[ \t]+", " ", l).strip() for l in text.splitlines()]
    lines = [l for l in lines if l]
    return "\n".join(lines).strip()


def normalize_chapter_title(title: str) -> str:
    t = clean_text(title)
    t = t.replace("Feeld Craft", "Field Craft")
    t = re.sub(r"\s+Multiple Choice Questions \(MCQs\)$", "", t, flags=re.I)
    return t


def extract_sequential_options(q_and_opts: str):
    """Try multiple option marker styles: (a)-(e), a)-e), (1)-(5), 1.-5., mixed (a)+2., (i)-(v), and unlabeled lines."""
    # 1. Parenthesized letters: (a), ( a), (A), or a) b) c) d)
    strict_alpha = re.compile(r"(?:^|(?<=[\s.;a-zA-Z0-9]))\s*\(\s*([a-eA-E])\s*\)\.?\s*")
    no_open_alpha = re.compile(r"(?:^|(?<=[\s.;\d]))\(?([a-eA-E])\)\s*")
    expected_letters = ["a", "b", "c", "d", "e"]

    for pat in (strict_alpha, no_open_alpha):
        matches = list(pat.finditer(q_and_opts))
        filtered = []
        for m in matches:
            ch = m.group(1).lower()
            if len(filtered) < 5 and ch == expected_letters[len(filtered)]:
                filtered.append(m)
        if len(filtered) >= 2:
            q_text = clean_text(q_and_opts[: filtered[0].start()])
            options = [
                clean_text(q_and_opts[m.end() : (filtered[i + 1].start() if i + 1 < len(filtered) else len(q_and_opts))])
                for i, m in enumerate(filtered)
            ]
            if all(options):
                return q_text, options, "alpha"

    # 2. Parenthesized numbers: (1) ... (2) ... (3) ... (4)
    pat_pnum = re.compile(r"(?:^|\s)\(\s*([1-5])\s*\)\s*")
    matches_pnum = list(pat_pnum.finditer(q_and_opts))
    filtered_pnum = []
    for m in matches_pnum:
        if len(filtered_pnum) < 5 and m.group(1) == str(len(filtered_pnum) + 1):
            filtered_pnum.append(m)
    if len(filtered_pnum) >= 2:
        q_text = clean_text(q_and_opts[: filtered_pnum[0].start()])
        options = [
            clean_text(q_and_opts[m.end() : (filtered_pnum[i + 1].start() if i + 1 < len(filtered_pnum) else len(q_and_opts))])
            for i, m in enumerate(filtered_pnum)
        ]
        if all(options):
            return q_text, options, "num"

    # 3. Line-start numbers or mixed (a) + 2./(2)
    pat_mixed = re.compile(r"(?m)^\s*(?:\(\s*([a1-5])\s*\)|([1-5])\.)\s+")
    matches_mixed = list(pat_mixed.finditer(q_and_opts))
    filtered_mixed = []
    for m in matches_mixed:
        tok = (m.group(1) or m.group(2)).lower()
        idx = len(filtered_mixed) + 1
        if idx <= 5 and ((idx == 1 and tok in ("a", "1")) or (idx > 1 and tok == str(idx))):
            filtered_mixed.append(m)
    if len(filtered_mixed) >= 2:
        q_text = clean_text(q_and_opts[: filtered_mixed[0].start()])
        options = [
            clean_text(q_and_opts[m.end() : (filtered_mixed[i + 1].start() if i + 1 < len(filtered_mixed) else len(q_and_opts))])
            for i, m in enumerate(filtered_mixed)
        ]
        if all(options):
            return q_text, options, "num"

    # 4. Roman numerals: (i) (ii) (iii) (iv)
    pat_rom = re.compile(r"(?:^|\s)\(\s*(i|ii|iii|iv|v)\s*\)\s*", re.I)
    rom_seq = ["i", "ii", "iii", "iv", "v"]
    matches_rom = list(pat_rom.finditer(q_and_opts))
    filtered_rom = []
    for m in matches_rom:
        if len(filtered_rom) < 5 and m.group(1).lower() == rom_seq[len(filtered_rom)]:
            filtered_rom.append(m)
    if len(filtered_rom) >= 2:
        q_text = clean_text(q_and_opts[: filtered_rom[0].start()])
        options = [
            clean_text(q_and_opts[m.end() : (filtered_rom[i + 1].start() if i + 1 < len(filtered_rom) else len(q_and_opts))])
            for i, m in enumerate(filtered_rom)
        ]
        if all(options):
            return q_text, options, "roman"

    # 5. Unlabeled line-by-line options (where PDF stripped bulleted list numbering)
    raw_lines = [clean_text(l) for l in q_and_opts.splitlines() if clean_text(l)]
    if len(raw_lines) >= 5:
        # Find where the question ends (usually line ending with ?, :-, :, or .)
        q_end = 0
        for idx, l in enumerate(raw_lines[:-4]):
            if l.endswith(("?", ":-", ":")):
                q_end = idx + 1
                break
        if q_end == 0:
            q_end = len(raw_lines) - 4
        q_lines = raw_lines[:q_end]
        opt_lines = raw_lines[q_end:]
        if len(opt_lines) == 4 and q_lines:
            # Strip any stray partial marker like "(a)" or "(d)"
            cleaned_opts = [re.sub(r"^(?:\(\s*[a-dA-D1-4]\s*\)|[a-dA-D1-4][\.\)])\s*", "", o).strip() for o in opt_lines]
            if all(cleaned_opts):
                return " ".join(q_lines), cleaned_opts, "alpha"

    return None


def parse_question_block(block_text: str):
    text = re.sub(r"•\s*\n?\s*", "", block_text)

    ans_split = re.search(
        r"(?im)^\s*(?:Correct\s*Answer\s*[:;]|Answer\s*Key\s*[:;]|Answer\s*[:;]|Detailed\s+Option-by-Option\s+Explanation\s*[:;]|Option-wise\s+Explanations?\s*[:;]|Option\s+Explanations\s*[:;]|Explanation\s*[:;])",
        text,
    )
    if ans_split:
        q_and_opts = text[: ans_split.start()].strip()
        ans_and_exp = text[ans_split.start() :].strip()
    else:
        ans_inline = re.search(
            r"(?i)\b(?:Correct\s*Answer\s*[:;]|Answer\s*Key\s*[:;]|Answer\s*[:;]|Detailed\s+Option-by-Option\s+Explanation\s*[:;]|Option-wise\s+Explanations?\s*[:;]|Option\s+Explanations\s*[:;]|Explanation\s*[:;])",
            text,
        )
        if not ans_inline:
            return None
        q_and_opts = text[: ans_inline.start()].strip()
        ans_and_exp = text[ans_inline.start() :].strip()

    q_and_opts = re.sub(r"^(?:Q\s*\d+\s*[\.\):]|Question\s+\d+\s*[\.\):]?)\s*", "", q_and_opts, flags=re.I).strip()

    extracted = extract_sequential_options(q_and_opts)
    if not extracted:
        return None
    q_text, options, opt_style = extracted

    exp_marker = re.search(
        r"(?i)(?:Detailed\s+Option-by-Option\s+Explanation|Option\s+Breakdown\s*&\s*Educational\s+Analysis|Option-wise\s+Explanations?|Option\s+Explanations|Explanation)\s*[:;]",
        ans_and_exp,
    )
    if exp_marker:
        ans_line = clean_text(ans_and_exp[: exp_marker.start()])
        explanation = clean_multiline(ans_and_exp[exp_marker.end() :])
    else:
        lines = ans_and_exp.splitlines()
        ans_line = clean_text(lines[0]) if lines else ""
        explanation = clean_multiline("\n".join(lines[1:])) if len(lines) > 1 else ""

    ans_val = re.sub(
        r"^(?:Correct\s*Answer\s*[:;]|Answer\s*Key\s*[:;]|Answer\s*[:;])\s*",
        "",
        ans_line,
        flags=re.I,
    ).strip()

    correct_index = None
    rom_map = {"i": 0, "ii": 1, "iii": 2, "iv": 3, "v": 4}

    key_match = re.search(r"Answer\s*Key\s*:\s*\(?\s*([a-eA-E1-5])\s*\)?", ans_val, re.I)
    if key_match:
        tok = key_match.group(1).lower()
        correct_index = (ord(tok) - ord("a")) if tok in "abcde" else (int(tok) - 1)
    else:
        m_rom = re.search(r"\(\s*(i|ii|iii|iv|v)\s*\)", ans_val, re.I)
        if opt_style == "roman" and m_rom:
            correct_index = rom_map[m_rom.group(1).lower()]
        else:
            m_opt = re.search(r"(?:Option\s*)?\(?\s*([a-eA-E])\s*\)", ans_val)
            if m_opt:
                correct_index = ord(m_opt.group(1).lower()) - ord("a")
            else:
                m_pnum = re.search(r"(?:\(\s*([1-5])\s*\)|^([1-5])\.)", ans_val)
                if m_pnum:
                    num = m_pnum.group(1) or m_pnum.group(2)
                    correct_index = int(num) - 1

    # Cross-check with explanation "(x) ...: Correct", "Option (X) (CORRECT)", or "Option B (CORRECT)"
    exp_correct = re.search(
        r"(?i)(?:\(\s*([a-e1-5])\s*\)|Option\s+\(?\s*([a-e1-5])\s*\)?)[^\n]{0,80}?\bCORRECT\b",
        explanation,
    )
    if exp_correct:
        tok = (exp_correct.group(1) or exp_correct.group(2)).lower()
        exp_idx = (ord(tok) - ord("a")) if tok in "abcde" else (int(tok) - 1)
        if correct_index is None or correct_index >= len(options):
            correct_index = exp_idx

    if correct_index is None or correct_index < 0 or correct_index >= len(options):
        return None

    letter = chr(ord("a") + correct_index)
    correct_answer_text = f"({letter}) {options[correct_index]}"

    if not explanation:
        explanation = f"Correct Answer: {correct_answer_text}"

    return q_text, options, correct_index, correct_answer_text, explanation


def main():
    doc = pymupdf.open(PDF_PATH)
    total_pages = len(doc)

    current_category = "PI"
    current_subject = "Map Reading"
    current_chapter = "Chapter MR-I: Introduction to Maps and Conventional Signs, Scales & Grid Systems"
    in_zone_c = False

    records = []

    for p_idx in range(total_pages):
        p_num = p_idx + 1
        page_text = doc[p_idx].get_text("text")
        lines = page_text.splitlines()

        if p_num in (1, 231, 560):
            if p_num == 231:
                current_category = "ANO"
            if p_num == 560:
                in_zone_c = True
            continue

        if p_num == 190 and current_subject == "Drones":
            current_category = "PI"
            current_subject = "Armed Forces"
            current_chapter = "Chapter AF-I: Basic Organization of Armed Forces"

        if p_num == 595:
            current_category = "ANO"
            current_subject = "Physical and Mental Wellness"
            current_chapter = "Supplementary Practice: Part 1: Physical Fitness Components & Parameter-Based Assessments (PBAs)"
        elif p_num == 625:
            current_category = "ANO"
            current_subject = "SSCD"
            current_chapter = "Supplementary Practice: SSCD"
        elif p_num == 648:
            current_category = "ANO"
            current_subject = "Personality Development and Leadership"
            current_chapter = "Supplementary Practice: Personality Development and Leadership (PDLS)"
        elif p_num == 665:
            current_category = "ANO"
            current_subject = "Disaster Management"
            current_chapter = "Supplementary Practice: Disaster Management"

        i = 0
        while i < len(lines):
            raw_line = lines[i]
            s = raw_line.strip()

            if in_zone_c:
                if s == "FCBC":
                    current_category = "PI"
                    current_subject = "Field Craft and Battle Craft"
                    current_chapter = "Supplementary Practice: FCBC"
                    i += 1
                    continue
                elif re.match(r"^(?:LEVEL|Level)\s+([I|V|X]+)", s) and current_subject == "Field Craft and Battle Craft":
                    current_chapter = f"Supplementary Practice: FCBC {s.title()}"
                    i += 1
                    continue
                elif s == "MAP READING":
                    current_category = "PI"
                    current_subject = "Map Reading"
                    current_chapter = "Supplementary Practice: Map Reading"
                    i += 1
                    continue
                elif s == "HH" or re.match(r"^Part\s+(\d+)\s*:", s):
                    if s == "HH":
                        current_category = "ANO"
                        current_subject = "Physical and Mental Wellness"
                        current_chapter = "Supplementary Practice: Physical & Mental Wellness"
                        i += 1
                        continue
                    elif current_subject == "Physical and Mental Wellness":
                        current_chapter = f"Supplementary Practice: {clean_text(s)}"
                        i += 1
                        continue
                    elif p_num >= 734:
                        current_category = "PI"
                        current_subject = "Drones"
                        current_chapter = f"Drone SOP Bank: {clean_text(s)}"
                        i += 1
                        continue
                elif s == "PDLS":
                    current_category = "ANO"
                    current_subject = "Personality Development and Leadership"
                    current_chapter = "Supplementary Practice: Personality Development and Leadership (PDLS)"
                    i += 1
                    continue
                elif s == "DISASTER MANAGEMENT":
                    current_category = "ANO"
                    current_subject = "Disaster Management"
                    current_chapter = "Supplementary Practice: Disaster Management"
                    i += 1
                    continue
                elif s == "WEAPON TRAINING":
                    current_category = "PI"
                    current_subject = "Weapon Training"
                    current_chapter = "Supplementary Practice: Weapon Training"
                    i += 1
                    continue
                elif s == "MILITARY EQUIPMENT":
                    current_category = "PI"
                    current_subject = "Military Weapons and Equipment"
                    i += 1
                    continue

            chap_m = re.match(r"^(?:CHAPTER|Chapter)\s+([A-Z]+)-([IVXLC0-9]+)\s*:\s*(.+)$", s)
            if chap_m:
                prefix = chap_m.group(1).upper()
                roman = chap_m.group(2)
                title_part = chap_m.group(3)
                if i + 1 < len(lines):
                    nxt = lines[i + 1].strip()
                    if (
                        nxt
                        and not re.match(r"^(Q\s*\d+\.|Question\s+\d+|\(a\)|\(A\)|1\.)", nxt)
                        and len(nxt) < 70
                        and not nxt.endswith("?")
                    ):
                        title_part = f"{title_part} {nxt}"
                        i += 1

                if prefix in PREFIX_TO_META:
                    cat, subj = PREFIX_TO_META[prefix]
                    current_category = cat
                    current_subject = subj
                prefix_label = "Supplementary " if in_zone_c else ""
                current_chapter = f"{prefix_label}Chapter {prefix}-{roman}: {normalize_chapter_title(title_part)}"
                i += 1
                continue

            if in_zone_c and p_num in range(680, 690) and re.search(r"Q\d+\.\s+Which HADR operation", s):
                current_category = "ANO"
                current_subject = "Military History"
                current_chapter = "Supplementary Practice: Military History & HADR"

            records.append((p_num, current_category, current_subject, current_chapter, raw_line))
            i += 1

    q_start_re = re.compile(r"^\s*(?:Q\s*\d+\s*[\.\)]|Question\s+\d+)\s*(?:$|\s)", re.I)

    blocks = []
    cur_block = None

    for p_num, cat, subj, chap, line in records:
        if q_start_re.match(line) and not re.match(r"^\s*Question\s+\d+\s+to\s+", line, re.I):
            if cur_block is not None:
                blocks.append(cur_block)
            cur_block = {
                "page": p_num,
                "category": cat,
                "subject": subj,
                "chapter": chap,
                "lines": [line],
            }
        else:
            if cur_block is not None:
                cur_block["lines"].append(line)

    if cur_block is not None:
        blocks.append(cur_block)

    questions = []
    malformed = []
    chap_counters = {}
    existing_ids = set()

    for b in blocks:
        raw_text = "\n".join(b["lines"])
        parsed = parse_question_block(raw_text)
        if parsed is None:
            malformed.append(
                {
                    "page": b["page"],
                    "category": b["category"],
                    "subject": b["subject"],
                    "chapter": b["chapter"],
                    "preview": clean_text(raw_text)[:160],
                }
            )
            continue

        q_text, options, correct_idx, correct_ans_text, explanation = parsed
        key = (b["category"], b["subject"], b["chapter"])
        chap_counters[key] = chap_counters.get(key, 0) + 1
        q_num = chap_counters[key]

        abbr = SUBJECT_ABBR.get(b["subject"], "GEN")
        cm = re.search(r"Chapter\s+[A-Z]+-([IVXLC0-9]+)", b["chapter"])
        chap_code = cm.group(1) if cm else f"S{len(chap_counters):02d}"
        q_id = f"{b['category']}-{abbr}-{chap_code}-Q{q_num:03d}"
        if q_id in existing_ids:
            q_id = f"{b['category']}-{abbr}-P{b['page']:03d}-Q{q_num:03d}"
            while q_id in existing_ids:
                q_id += "x"
        existing_ids.add(q_id)

        questions.append(
            {
                "id": q_id,
                "category": b["category"],
                "subject": b["subject"],
                "chapter": b["chapter"],
                "question": q_text,
                "options": options,
                "correctIndex": correct_idx,
                "correctAnswerText": correct_ans_text,
                "explanation": explanation,
                "sourcePage": b["page"],
            }
        )

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(questions, f, ensure_ascii=False, indent=2)

    summary = {}
    for q in questions:
        cat = q["category"]
        subj = q["subject"]
        chap = q["chapter"]
        summary.setdefault(cat, {}).setdefault(subj, {}).setdefault(chap, 0)
        summary[cat][subj][chap] += 1

    lines_out = []
    lines_out.append("PADHIORUGALLU EXAM SIMULATOR (PES) - EXTRACTION REPORT")
    lines_out.append("=" * 65)
    lines_out.append(f"Source PDF: {PDF_PATH} ({total_pages} pages)")
    lines_out.append(f"Total Question Blocks Detected: {len(blocks)}")
    lines_out.append(f"Successfully Parsed MCQs:       {len(questions)}")
    lines_out.append(f"Malformed / Flagged Blocks:     {len(malformed)}")
    lines_out.append("")

    for cat in ("PI", "ANO"):
        subjs = summary.get(cat, {})
        cat_total = sum(sum(c.values()) for c in subjs.values())
        lines_out.append(f"CATEGORY: {cat} ({len(subjs)} Subjects, {cat_total} MCQs)")
        lines_out.append("-" * 65)
        for subj, chaps in subjs.items():
            subj_total = sum(chaps.values())
            lines_out.append(f"  * {subj} ({len(chaps)} chapters, {subj_total} MCQs)")
            for chap, cnt in chaps.items():
                lines_out.append(f"      - {chap}: {cnt}")
        lines_out.append("")

    if malformed:
        lines_out.append("FLAGGED / MALFORMED BLOCKS (FOR REVIEW):")
        lines_out.append("-" * 65)
        for m in malformed[:50]:
            lines_out.append(f"  [p.{m['page']}] {m['category']} > {m['subject']}: {m['preview']}")
        if len(malformed) > 50:
            lines_out.append(f"  ... and {len(malformed) - 50} more.")

    report_str = "\n".join(lines_out)
    with open(REPORT_PATH, "w", encoding="utf-8") as f:
        f.write(report_str)

    print(f"Extracted {len(questions)} MCQs ({len(malformed)} flagged). Report saved to {REPORT_PATH}.")


if __name__ == "__main__":
    main()
