"""Scan Benchmarking_Dataset_80_20 and pick unit-test fixture images."""

from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2] / "Annotated_Dataset" / "Benchmarking_Dataset_80_20"
NUM_CLASSES = 6
OUT = Path(__file__).resolve().parents[1] / "__tests__" / "fixtures" / "benchmark-unit-test-images.json"
SPLIT_RANK = {"valid": 0, "test": 1, "train": 2, "external_60": 3}

# Curated stems (valid split) — verified by annotation scan
CURATED_STEMS = [
    "anonymous_003-007-1386-00_1733813520372_Frontal_View",  # 13× ICDAS 1
    "anonymous-mandibularView-1727270866811",  # 12 boxes, 9× ICDAS 6
    "anonymous_003-008-1203-01_1732790749679_Right_Lateral_View",  # 12 boxes, ICDAS 1–4
    "anonymous_003-007-1059-01_1731392005920_Mandibular_View",  # ICDAS 1,2,5,6
    "anonymous_003-008-1396-00_1733833829814_Maxillary_Occlusal_View",  # 12 boxes, 11× ICDAS 2
    "anonymous_003-008-857-01_1730199751150_Maxillary_Occlusal_View",  # 9 boxes, 5× ICDAS 4
    "anonymous_003_007_419_00_1728451706078_Mandibular_View",
    "anonymous_003-008-743-00_1729599647750_Maxillary_Occlusal_View",
    "anonymous_003-007-837-00_1730101031010_Mandibular_View",
    "anonymous_003-008-1390-00_1733825468008_Mandibular_View",
]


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


def load_records() -> dict[str, dict]:
    by_stem: dict[str, dict] = {}
    for split in ("train", "valid", "test", "external_60"):
        ann_dir = ROOT / split / "annotations"
        img_dir = ROOT / split / "images"
        if not ann_dir.exists():
            continue
        for ann in ann_dir.glob("*.txt"):
            stem = ann.stem
            classes = parse_label_file(ann)
            img_path = find_image(img_dir, stem)
            if not classes or not img_path:
                continue
            counts = Counter(classes)
            by_stem[stem] = {
                "stem": stem,
                "split": split,
                "rel_ann": ann.relative_to(ROOT).as_posix(),
                "rel_img": img_path.relative_to(ROOT).as_posix(),
                "classes": classes,
                "unique": sorted(set(classes)),
                "n_boxes": len(classes),
                "class_counts": {str(k): v for k, v in sorted(counts.items())},
                "max_same_class": max(counts.values()),
            }
    return by_stem


def main() -> None:
    by_stem = load_records()
    final = [by_stem[s] for s in CURATED_STEMS if s in by_stem]
    if len(final) != 10:
        raise SystemExit(f"Expected 10 curated images, got {len(final)}")

    covered: set[int] = set()
    for r in final:
        covered |= set(r["unique"])

    five_plus = max(final, key=lambda r: r["n_boxes"])
    same_pick = max(
        (r for r in final if r["stem"] != five_plus["stem"]),
        key=lambda r: r["max_same_class"],
        default=five_plus,
    )

    payload = {
        "dataset_root": ROOT.as_posix(),
        "yolo_class_to_icdas": {str(i): i + 1 for i in range(NUM_CLASSES)},
        "criteria": {
            "ten_images": len(final) == 10,
            "union_covers_yolo_classes_0_to_5": sorted(covered) == list(range(NUM_CLASSES)),
            "has_image_with_5_plus_boxes": any(r["n_boxes"] >= 5 for r in final),
            "has_image_with_many_same_class_boxes": any(r["max_same_class"] >= 4 for r in final),
        },
        "highlighted": {
            "five_plus_boxes": {
                "stem": five_plus["stem"],
                "image": five_plus["rel_img"],
                "n_boxes": five_plus["n_boxes"],
                "class_counts": five_plus["class_counts"],
            },
            "many_same_class": {
                "stem": same_pick["stem"],
                "image": same_pick["rel_img"],
                "n_boxes": same_pick["n_boxes"],
                "max_same_class": same_pick["max_same_class"],
                "class_counts": same_pick["class_counts"],
            },
        },
        "images": [],
        "stats": {
            "total_annotated_images": len(by_stem),
            "union_icdas_codes": [c + 1 for c in sorted(covered)],
        },
    }

    for i, r in enumerate(final, 1):
        roles: list[str] = []
        if r["stem"] == five_plus["stem"]:
            roles.append("five_plus_boxes")
        if r["stem"] == same_pick["stem"]:
            roles.append("many_same_class")
        if r["n_boxes"] >= 5:
            roles.append("high_box_count")
        payload["images"].append(
            {
                "index": i,
                "stem": r["stem"],
                "split": r["split"],
                "image": r["rel_img"],
                "labels": r["rel_ann"],
                "yolo_classes": r["unique"],
                "icdas_codes": [c + 1 for c in r["unique"]],
                "n_boxes": r["n_boxes"],
                "class_counts": r["class_counts"],
                "max_boxes_single_class": r["max_same_class"],
                "roles": roles,
            }
        )

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(json.dumps(payload, indent=2))
    print(f"\nWrote {OUT}")


if __name__ == "__main__":
    main()
