import json
import sys

DATA_PATH = "public/data/questions.json"


def main():
    with open(DATA_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)

    errors = []
    seen_ids = set()

    for idx, q in enumerate(data):
        qid = q.get("id", f"INDEX_{idx}")
        if not qid or qid in seen_ids:
            errors.append(f"[{idx}] Duplicate or empty id: {qid}")
        seen_ids.add(qid)

        if q.get("category") not in ("PI", "ANO"):
            errors.append(f"[{qid}] Invalid category: {q.get('category')}")

        if not isinstance(q.get("question"), str) or len(q["question"].strip()) <= 5:
            errors.append(f"[{qid}] Question too short or missing")

        opts = q.get("options")
        if not isinstance(opts, list) or len(opts) < 2 or any(not isinstance(o, str) or not o.strip() for o in opts):
            errors.append(f"[{qid}] Invalid options: {opts}")

        c_idx = q.get("correctIndex")
        if not isinstance(c_idx, int) or not isinstance(opts, list) or not (0 <= c_idx < len(opts)):
            errors.append(f"[{qid}] Invalid correctIndex {c_idx} for {len(opts) if isinstance(opts, list) else 0} options")

        if not isinstance(q.get("explanation"), str) or len(q["explanation"].strip()) == 0:
            errors.append(f"[{qid}] Missing explanation")

    print(f"Validated {len(data)} questions. Schema errors: {len(errors)}")
    if errors:
        for e in errors[:25]:
            print("  ERROR:", e)
        sys.exit(1)

    print("ALL VALIDATION CHECKS PASSED (0 schema errors).")
    sys.exit(0)


if __name__ == "__main__":
    main()
