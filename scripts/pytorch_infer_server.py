"""
Local PyTorch inference for the ICDAS app (same stack as golden_inference.py).

The React Native app cannot run PyTorch inside the JS runtime. When you set
EXPO_PUBLIC_PYTORCH_SERVER in Mobile App/.env, the app POSTs the image here and
uses these results (parity with best.pt).

Usage (from Thesis repo, venv with torch + opencv):

  cd "Mobile App"
  pip install flask
  python scripts/pytorch_infer_server.py --weights "..\\yolov5_80_20\\runs\\icdas_benchmark_80_20\\yolov5s_benchmark\\weights\\best.pt"

Android emulator: set EXPO_PUBLIC_PYTORCH_SERVER=http://10.0.2.2:8765
Physical device on same Wi‑Fi: use your PC's LAN IP, e.g. http://192.168.1.5:8765
"""
from __future__ import annotations

import argparse
import base64
import json
import sys
from pathlib import Path

try:
    from flask import Flask, jsonify, request
except ImportError as e:  # pragma: no cover
    raise SystemExit("Install Flask: pip install flask") from e


def _load_backend(yolov5_root: Path, weights: Path):
    yolov5 = yolov5_root.resolve()
    if not yolov5.is_dir():
        raise SystemExit(f"yolov5 root not found: {yolov5}")
    sys.path.insert(0, str(yolov5))
    import cv2
    import numpy as np
    import torch
    from models.common import DetectMultiBackend
    from utils.augmentations import letterbox
    from utils.general import non_max_suppression, scale_boxes

    model = DetectMultiBackend(str(weights.resolve()), device=torch.device("cpu"), dnn=False, fp16=False)
    stride = max(int(model.stride), 32) if hasattr(model, "stride") else 32
    return model, stride, cv2, np, torch, letterbox, non_max_suppression, scale_boxes


def main() -> None:
    here = Path(__file__).resolve().parent
    mobile_app = here.parent
    thesis = mobile_app.parent

    p = argparse.ArgumentParser()
    p.add_argument("--weights", type=Path, required=True, help="Path to best.pt")
    p.add_argument(
        "--yolov5-root",
        type=Path,
        default=thesis / "ML_Training" / "yolov5",
        help="YOLOv5 repo root (for models.common, utils.*)",
    )
    p.add_argument("--host", default="0.0.0.0", help="Bind address (0.0.0.0 = all interfaces)")
    p.add_argument("--port", type=int, default=8765)
    p.add_argument("--conf", type=float, default=0.2)
    p.add_argument("--iou", type=float, default=0.45)
    args = p.parse_args()

    model, stride, cv2, np, torch, letterbox, non_max_suppression, scale_boxes = _load_backend(
        args.yolov5_root, args.weights
    )

    app = Flask(__name__)

    @app.route("/health", methods=["GET"])
    def health():
        return jsonify({"ok": True, "backend": "pytorch", "weights": str(args.weights)})

    @app.route("/infer", methods=["POST"])
    def infer():
        if not request.is_json:
            return jsonify({"ok": False, "error": "Expected application/json"}), 400
        body = request.get_json(silent=True) or {}
        b64 = body.get("image_base64")
        if not b64 or not isinstance(b64, str):
            return jsonify({"ok": False, "error": "Missing image_base64 string"}), 400
        conf = float(body.get("conf", args.conf))
        iou = float(body.get("iou", args.iou))
        try:
            raw = base64.b64decode(b64.strip().split(",")[-1])
        except Exception as e:  # noqa: BLE001
            return jsonify({"ok": False, "error": f"base64 decode failed: {e}"}), 400
        try:
            buf = np.frombuffer(raw, dtype=np.uint8)
            bgr = cv2.imdecode(buf, cv2.IMREAD_COLOR)
            if bgr is None:
                return jsonify({"ok": False, "error": "cv2.imdecode failed (need JPEG/PNG bytes)"}), 400
            im0 = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
            im, _ratio, _pad = letterbox(im0, (640, 640), stride=stride, auto=False)
            im_chw = im.transpose((2, 0, 1))
            im_chw = np.ascontiguousarray(im_chw)
            im_t = torch.from_numpy(im_chw).to(torch.device("cpu")).float() / 255.0
            im_t = im_t.unsqueeze(0)
            pred = model(im_t)
            if isinstance(pred, (list, tuple)):
                pred = pred[0]
            det = non_max_suppression(pred, conf_thres=conf, iou_thres=iou, max_det=300)[0]
            det_np = det.cpu().numpy()
            if det_np.size:
                scale_boxes((im_chw.shape[1], im_chw.shape[2]), det_np[:, :4], im0.shape[:2])
            dets = [
                {"xyxy": row[:4].tolist(), "conf": float(row[4]), "cls": int(row[5])} for row in det_np
            ]
            return jsonify(
                {
                    "ok": True,
                    "conf_thres": conf,
                    "iou_thres": iou,
                    "image_shape_hw": list(im0.shape[:2]),
                    "detections": dets,
                }
            )
        except Exception as e:  # noqa: BLE001
            return jsonify({"ok": False, "error": str(e)}), 500

    print(f"Serving PyTorch {args.weights.name} on http://{args.host}:{args.port}")
    print("POST /infer JSON { image_base64, conf?, iou? }  |  GET /health")
    app.run(host=args.host, port=args.port, threaded=True)
