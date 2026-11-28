import pymupdf
import re

doc = pymupdf.open("raw_assets/PES.pdf")

chapters = []
for i, page in enumerate(doc):
    text = page.get_text("text")
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    for idx, line in enumerate(lines):
        if re.match(r"^(?:CHAPTER|Chapter)\s+[A-Z0-9\-]+", line):
            nxt = lines[idx+1] if idx+1 < len(lines) else ""
            chapters.append((i + 1, line, nxt if len(nxt) < 70 and not re.match(r"^(Q\d+|Question|\(a\))", nxt) else ""))
        elif re.match(r"^Part\s+\d+\s*:", line, re.I):
            chapters.append((i + 1, line, ""))
        elif re.match(r"^(?:LEVEL|Level)\s+[I|V|X|1-9]+", line):
            chapters.append((i + 1, line, ""))

print(f"Total chapter/part/level markers: {len(chapters)}")
for p, c, nxt in chapters:
    print(f"p.{p:>3}: {c} {('['+nxt+']') if nxt else ''}")
