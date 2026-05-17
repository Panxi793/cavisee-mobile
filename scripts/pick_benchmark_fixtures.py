"""Scan Benchmarking_Dataset_80_20 and pick unit-test fixture images."""

from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2] / "Annotated_Dataset" / "Benchmarking_Dataset_80_20"
NUM_CLASSES = 6
OUT = Path(__file__).resolve().parents[1] / "__tests__" / "fixtures" / "benchmark-unit-test-images.json"


def parse_label_file(p: Path) -> list[int]:
    if not p.exists():
        return []
    classes: list[int] = []
    for line in p.read_text(encoding="utf-8").strip().splitlines():
        line = line.strip()
        if not line:
            continue
        parts = line.split()
        if len(parts) >= 5:
            classes.append(int(parts[0]))
    return classes


def find_image(img_dir: Path, stem: str) -> Path | None:
    if not img_dir.exists():
        return None
    for ext in (".jpg", ".jpeg", ".png", ".JPG", ".JPEG", ".PNG"):
        cand = img_dir / f"{stem}{ext}"
        if cand.exists():
            return cand
    matches = list(img_dir.glob(f"{stem}.*"))
    return matches[0] if matches else None


def load_records() -> list[dict]:
    records: list[dict] = []
    for split in ("train", "valid", "test", "external_60"):
        ann_dir = ROOT / split / "annotations"
        img_dir = ROOT / split / "images"
        if not ann_dir.exists():
            continue
        for ann in ann_dir.glob("*.txt"):
            stem = ann.stem
            classes = parse_label_file(ann)
            if not classes:
                continue
            img_path = find_image(img_dir, stem)
            counts = Counter(classes)
            records.append(
                {
                    "stem": stem,
                    "split": split,
                    "rel_ann": ann.relative_to(ROOT).as_posix(),
                    "rel_img": img_path.relative_to(ROOT).as_posix() if img_path else None,
                    "classes": classes,
                    "unique": sorted(set(classes)),
                    "n_boxes": len(classes),
                    "class_counts": {str(k): v for k, v in sorted(counts.items())},
                    "max_same_class": max(counts.values()),
                }
            )
    return records


def greedy_cover(records: list[dict], k: int = 10) -> tuple[list[dict], set[int]]:
    all_cls = set(range(NUM_CLASSES))
    chosen: list[dict] = []
    covered: set[int] = set()
    pool = sorted(records, key=lambda r: (len(r["unique"]), r["n_boxes"]), reverse=True)
    while len(chosen) < k and covered != all_cls and pool:
        best = max(pool, key=lambda r: len(set(r["unique"]) - covered))
        gain = len(set(best["unique"]) - covered)
        if gain == 0:
            break
        chosen.append(best)
        covered |= set(best["unique"])
        pool.remove(best)
    return chosen, covered


def main() -> None:
    records = load_records()
    many_boxes = sorted(
        [r for r in records if r["n_boxes"] >= 5],
        key=lambda r: (-r["n_boxes"], -r["max_same_class"]),
    )
    same_class_heavy = sorted(
        [r for r in records if r["max_same_class"] >= 3],
        key=lambda r: (-r["max_same_class"], -r["n_boxes"]),
    )
    # Prefer valid/test for the curated 10
    def split_rank(s: str) -> int:
        return {"valid": 0, "test": 1, "train": 2, "external_60": 3}.get(s, 9)

    curated: list[dict] = []
    covered2: set[int] = set()
    pool = sorted(records, key=lambda r: (split_rank(r["split"]), -len(r["unique"]), -r["n_boxes"]))
    while len(curated) < 10 and covered2 != set(range(NUM_CLASSES)) and pool:
        best = max(pool, key=lambda r: (len(set(r["unique"]) - covered2), -split_rank(r["split"]), r["n_boxes"]))
        if len(set(best["unique"]) - covered2) == 0 and covered2 != set(range(NUM_CLASSES)):
            # fill missing singletons
            missing = set(range(NUM_CLASSES)) - covered2
            pick = next((r for r in pool if any(c in missing for c in r["unique"])), None)
            if pick is None:
                break
            best = pick
        curated.append(best)
        covered2 |= set(best["unique"])
        pool.remove(best)

    five_plus = next((r for r in many_boxes if r["split"] in ("valid", "test")), many_boxes[0] if many_boxes else None)
    same_class_pick = next(
        (r for r in same_class_heavy if r["split"] in ("valid", "test") and r not in curated),
        same_class_heavy[0] if same_class_heavy else None,
    )

    # Ensure five_plus and same_class in final 10 if not already
    final = list(curated)
    for extra in (five_plus, same_class_pick):
        if extra and extra not in final:
            if len(final) >= 10:
                final[-1] = extra
            else:
                final.append(extra)
    final = final[:10]

    payload = {
        "dataset_root": ROOT.as_posix(),
        "class_names": {str(i): f"ICDAS_{i+1}" for i in range(NUM_CLASSES)},
        "criteria": {
            "ten_images_cover_all_yolo_classes_0_to_5": sorted(covered2) == list(range(NUM_CLASSES)),
            "five_plus_boxes": five_plus["rel_img"] if five_plus else None,
            "many_same_class_label": same_class_pick["rel_img"] if same_class_pick else None,
        },
        "images": [
            {
                "index": i + 1,
                "stem": r["stem"],
                "split": r["split"],
                "image": r["rel_img"],
                "labels": r["rel_ann"],
                "yolo_classes": r["unique"],
                "icdas_codes": [c + 1 for c in r["unique"]],
                "n_boxes": r["n_boxes"],
                "class_counts": r["class_counts"],
                "max_boxes_single_class": r["max_same_class"],
                "roles": [],
            }
            for i, r in enumerate(final)
        ],
        "stats": {
            "total_annotated_images": len(records),
            "images_with_5_plus_boxes": len(many_boxes),
            "images_with_3_plus_same_class": len(same_class_heavy),
        },
    }
    for row in payload["images"]:
        if five_plus and row["stem"] == five_plus["stem"]:
            row["roles"].append("five_plus_boxes")
        if same_class_pick and row["stem"] == same_class_pick["stem"]:
            row["roles"].append("many_same_class")
        if row["n_boxes"] >= 5:
            row["roles"].append("high_box_count")

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(json.dumps(payload, indent=2))
    print(f"\nWrote {OUT}")


if __name__ == "__main__":
    main()
