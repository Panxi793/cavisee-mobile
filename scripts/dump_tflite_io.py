"""Print TensorFlow Lite model input/output tensor names, shapes, and dtypes."""
from __future__ import annotations

import argparse

try:
    import tensorflow as tf
except ImportError as e:  # pragma: no cover
    raise SystemExit("Install tensorflow: pip install tensorflow") from e


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--model", required=True, help="Path to .tflite")
    args = p.parse_args()

    interp = tf.lite.Interpreter(model_path=args.model)
    interp.allocate_tensors()
    print("=== INPUTS ===")
    for d in interp.get_input_details():
        print(d["name"], d["shape"], d["dtype"], "quantization:", d.get("quantization"))
    print("=== OUTPUTS ===")
    for d in interp.get_output_details():
        print(d["name"], d["shape"], d["dtype"], "quantization:", d.get("quantization"))


if __name__ == "__main__":
    main()
