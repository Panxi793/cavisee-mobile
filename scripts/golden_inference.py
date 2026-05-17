"""
Run YOLOv5 TFLite inference + NMS in Python (same utils as yolov5) and write JSON for app parity tests.

Usage (from repo root or Mobile App folder, adjust --yolov5-root):

  python scripts/golden_inference.py --yolov5-root ../ML_Training/yolov5 \\
      --model assets/model/best-fp16.tflite --img fixture.jpg --out scripts/golden-output.json
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--yolov5-root", type=Path, default=Path(__file__).resolve().parents[2] / "ML_Training" / "yolov5")
    p.add_argument("--model", type=Path, required=True)
    p.add_argument("--img", type=Path, required=True)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--conf", type=float, default=0.20)
    p.add_argument("--iou", type=float, default=0.45)
    args = p.parse_args()

    yolov5 = args.yolov5_root.resolve()
    if not yolov5.is_dir():
        raise SystemExit(f"yolov5 root not found: {yolov5}")

    sys.path.insert(0, str(yolov5))

    import cv2
    import numpy as np
    import torch
    from models.common import DetectMultiBackend
    from utils.augmentations import letterbox
    from utils.general import non_max_suppression, scale_boxes

    model = DetectMultiBackend(str(args.model), device=torch.device("cpu"), dnn=False, fp16=False)
    stride = max(int(model.stride), 32) if hasattr(model, "stride") else 32

    bgr = cv2.imread(str(args.img))
    if bgr is None:
        raise SystemExit(f"Could not read image: {args.img}")
    im0 = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    im, _ratio, _pad = letterbox(im0, (640, 640), stride=stride, auto=False)
    im = im.transpose((2, 0, 1))
    im = np.ascontiguousarray(im)
    im_t = torch.from_numpy(im).to(torch.device("cpu")).float() / 255.0
    im_t = im_t.unsqueeze(0)

    pred = model(im_t)
    if isinstance(pred, (list, tuple)):
        pred = pred[0]
    det = non_max_suppression(pred, conf_thres=args.conf, iou_thres=args.iou, max_det=300)[0]
    det_np = det.cpu().numpy()
    if det_np.size:
        scale_boxes((im.shape[1], im.shape[2]), det_np[:, :4], im0.shape[:2])

    out = {
        "conf_thres": args.conf,
        "iou_thres": args.iou,
        "image_shape_hw": list(im0.shape[:2]),
        "detections": [
            {"xyxy": row[:4].tolist(), "conf": float(row[4]), "cls": int(row[5])} for row in det_np
        ],
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(out, indent=2), encoding="utf-8")
    print(f"Wrote {args.out} ({len(out['detections'])} boxes)")


if __name__ == "__main__":
    main()
