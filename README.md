# CaviSee

**On-device ICDAS-oriented dental caries screening** from smartphone intraoral photos — thesis companion app (Android, Expo + React Native + TensorFlow Lite).

> **Not a medical device.** Outputs are for research and education only; always confirm findings with a qualified clinician.

---

## Abstract

Dental caries remains one of the most prevalent chronic diseases worldwide, and delayed detection is especially common in low-resource settings where access to dental professionals and diagnostic tools is limited. This study developed and evaluated a lightweight artificial intelligence approach for lesion detection and ICDAS-based severity assessment from smartphone intraoral photographs. Using a matched experimental design, YOLOv5s and YOLOv8s were trained on a re-annotated dataset with lesion classes mapped to ICDAS 1–6 and evaluated under the same training controls, input settings, and reporting thresholds. Internal validation showed that YOLOv5s outperformed YOLOv8s in aggregate detection metrics (precision 0.4249, recall 0.5079, F1 0.4627, mAP@0.5 0.3918, mAP@0.5:0.95 0.2108), leading to its nomination for external validation. Both models showed clinically meaningful ordinal behavior, with many errors occurring in adjacent severity classes rather than distant category jumps, and both preserved strong binary collapsed-severity stratification. External validation on 60 held-out images labeled by a mid-level dentist yielded lower lesion-level detection performance for the nominated YOLOv5s model (precision 0.2267, recall 0.2671, F1 0.2453) but retained substantial ordinal agreement among non-missed matches (quadratic weighted kappa 0.7140) and high binary collapsed-severity agreement (0.9009). Automated inference was markedly faster than manual expert annotation. Overall, the findings support the feasibility of ICDAS-oriented AI screening from smartphone images and position YOLOv5s as the stronger lightweight candidate under the tested conditions, while highlighting key limitations in severe-class sensitivity, class imbalance, and generalization across external clinical references.

*Source: thesis manuscript abstract (ICDAS-based dental caries detection using YOLOv5s).*

---

## Features

- Capture or pick intraoral images; on-device **YOLOv5 → TFLite** inference (`react-native-fast-tflite`)
- **ICDAS 1–6** lesion codes with mild / moderate / severe grouping
- Spatially clustered result chips aligned with bounding boxes on the image
- Optional **PyTorch server** mode (`EXPO_PUBLIC_PYTORCH_SERVER`) for parity with `best.pt`
- Golden / export scripts under `scripts/` for model verification

---

## Quick start

**Requirements:** Node.js LTS, Android Studio (emulator or USB device), Java/Android SDK.

```powershell
cd "Mobile App"
npm install
copy .env.example .env
# Export weights (needs thesis venv + best.pt) — see docs/SETUP.md
python scripts/export_tflite_from_best.py
npx expo run:android
```

Full step-by-step guide: **[docs/SETUP.md](docs/SETUP.md)**.

**Model weights** (`assets/model/best-fp16.tflite`, ~14 MB) are **not** committed to this repo. Generate them from your trained `best.pt` using `scripts/export_tflite_from_best.py`.

**Icons / splash:** `assets/icon.png`, `assets/splash.png`, `assets/adaptive-icon.png` (see `app.json`).

---

## Scripts

| Script | Purpose |
|--------|---------|
| `scripts/export_tflite_from_best.py` | Export `best.pt` → TFLite + parity check |
| `scripts/golden_inference.py` | Compare PyTorch vs TFLite on a fixture image |
| `scripts/pytorch_infer_server.py` | Optional PC-side PyTorch inference API |

```powershell
npm test
```

---

## Configuration

Copy `.env.example` → `.env`:

| Variable | Effect |
|----------|--------|
| `EXPO_PUBLIC_SKIP_ML=1` | Demo UI without TFLite |
| `EXPO_PUBLIC_PYTORCH_SERVER=http://10.0.2.2:8765` | Use PC PyTorch server (emulator) |
| `EXPO_PUBLIC_CONF_THRES=0.2` | Detection confidence threshold |

Restart Metro after changing `.env`.

---

## Repository layout

```
Mobile App/
├── assets/          # icons, splash, model/ (TFLite not in git)
├── src/             # screens, inference pipeline, UI
├── scripts/         # export, golden tests, PyTorch server
├── docs/SETUP.md    # detailed Android setup
└── app.json         # Expo config (CaviSee)
```

---

## Publishing to GitHub

After `git init` in this folder, create an empty repo on GitHub named e.g. `cavisee-mobile`, then:

```powershell
git remote add origin https://github.com/YOUR_USER/cavisee-mobile.git
git branch -M main
git push -u origin main
```

---

## License

Academic / thesis prototype — contact the author before redistribution. Model weights and clinical use are subject to your institution’s policies.
