"""
Export ICDAS best.pt -> best-fp16.tflite using YOLOv5's export.py, copy into the Mobile App bundle,
and optionally verify TFLite vs PyTorch box counts on one image (same as golden_inference.py).

Run from anywhere; paths default to the standard Thesis layout.

  cd "Mobile App"
  python scripts/export_tflite_from_best.py

Requires: TensorFlow (export.py installs tensorflow-cpu<=2.15.1 if missing), torch, opencv,
same env you use for training/export. On Windows, enable long paths or use a short venv if pip fails.

See README "Step 1" for TensorFlow / NumPy notes.
"""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path


def _repo_roots(script: Path) -> tuple[Path, Path]:
    mobile = script.parent.parent
    thesis = mobile.parent
    return thesis, mobile


def _run(cmd: list[str], *, cwd: Path) -> None:
    print("+", " ".join(cmd), file=sys.stderr)
    subprocess.run(cmd, cwd=str(cwd), check=True)


def _count_boxes(json_path: Path) -> int:
    data = json.loads(json_path.read_text(encoding="utf-8"))
    return len(data.get("detections", []))


def main() -> int:
    script = Path(__file__).resolve()
    thesis, mobile = _repo_roots(script)
    default_weights = (
        thesis
        / "yolov5_80_20"
        / "runs"
        / "icdas_benchmark_80_20"
        / "yolov5s_benchmark"
        / "weights"
        / "best.pt"
    )
    default_fixture = (
        thesis
        / "Annotated_Dataset"
        / "Benchmarking_Dataset_80_20"
        / "valid"
        / "images"
        / "anonymous_005-007-1024-00_1731215533901_Mandibular_View.jpg"
    )

    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--weights", type=Path, default=default_weights, help="Path to best.pt")
    p.add_argument("--yolov5-root", type=Path, default=thesis / "ML_Training" / "yolov5")
    p.add_argument(
        "--out-tflite",
        type=Path,
        default=None,
        help="Copy exported .tflite here (default: Mobile App/assets/model/best-fp16.tflite)",
    )
    p.add_argument("--imgsz", type=int, default=640)
    p.add_argument("--device", default="cpu")
    p.add_argument("--no-verify", action="store_true", help="Skip golden_inference parity check")
    p.add_argument("--fixture", type=Path, default=default_fixture, help="JPEG for parity check")
    args = p.parse_args()

    weights = args.weights.resolve()
    if not weights.is_file():
        print(f"ERROR: weights not found: {weights}", file=sys.stderr)
        return 1

    yolov5 = args.yolov5_root.resolve()
    export_py = yolov5 / "export.py"
    if not export_py.is_file():
        print(f"ERROR: export.py not found: {export_py}", file=sys.stderr)
        return 1

    dest = (args.out_tflite or (mobile / "assets" / "model" / "best-fp16.tflite")).resolve()
    dest.parent.mkdir(parents=True, exist_ok=True)

    golden = mobile / "scripts" / "golden_inference.py"

    print(f"Exporting TFLite from:\n  {weights}\nusing:\n  {export_py}\n", file=sys.stderr)
    _run(
        [
            sys.executable,
            str(export_py),
            "--weights",
            str(weights),
            "--include",
            "tflite",
            "--imgsz",
            str(args.imgsz),
            "--device",
            args.device,
        ],
        cwd=yolov5,
    )

    exported = weights.with_name(weights.name.replace(".pt", "-fp16.tflite"))
    if not exported.is_file():
        print(f"ERROR: expected export at {exported}", file=sys.stderr)
        return 1

    shutil.copy2(exported, dest)
    print(f"Copied -> {dest} ({dest.stat().st_size} bytes)", file=sys.stderr)

    if args.no_verify or not args.fixture.is_file():
        if not args.no_verify and not args.fixture.is_file():
            print(f"WARN: fixture missing, skip verify: {args.fixture}", file=sys.stderr)
        return 0

    out_pt = mobile / "scripts" / ".export_verify_pt.json"
    out_tf = mobile / "scripts" / ".export_verify_tflite.json"
    for f in (out_pt, out_tf):
        f.unlink(missing_ok=True)

    common = [
        sys.executable,
        str(golden),
        "--yolov5-root",
        str(yolov5),
        "--img",
        str(args.fixture.resolve()),
        "--conf",
        "0.2",
        "--iou",
        "0.45",
    ]
    _run([*common, "--model", str(weights), "--out", str(out_pt)], cwd=mobile)
    _run([*common, "--model", str(dest), "--out", str(out_tf)], cwd=mobile)

    n_pt = _count_boxes(out_pt)
    n_tf = _count_boxes(out_tf)
    print(f"Parity check ({args.fixture.name}): PyTorch={n_pt} boxes, TFLite={n_tf} boxes", file=sys.stderr)
    if n_pt > 0 and n_tf == 0:
        print(
            "ERROR: TFLite produced zero boxes but PyTorch did not. Try TensorFlow 2.10–2.13, "
            "re-export, or check https://github.com/ultralytics/yolov5/issues/12489",
            file=sys.stderr,
        )
        return 2
    if n_pt != n_tf:
        print("WARN: box counts differ (quantization / NMS); compare JSON side-by-side.", file=sys.stderr)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
