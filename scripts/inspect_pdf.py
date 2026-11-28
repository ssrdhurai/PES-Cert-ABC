import fitz

doc = fitz.open("raw_assets/PES.pdf")
print(f"Total pages: {len(doc)}")

# Print sample pages: 1, 2, 3, 230, 231, 232, 559, 560, 561, 789
sample_pages = [0, 1, 2, 229, 230, 231, 558, 559, 560, 788]
for p in sample_pages:
    if p < len(doc):
        print(f"\n{'='*60}\nPAGE {p+1}\n{'='*60}")
        print(doc[p].get_text("text")[:1500])
