# Setup guide (Android)

Follow these steps **in order**. If you cloned only this repo, place your YOLOv5 checkout and `best.pt` wherever you like and pass paths to the scripts (defaults assume a sibling thesis tree: `../yolov5_80_20/`, `../ML_Training/yolov5/`).

---

## How to run the app (simple checklist)

### What you need installed

- **Node.js** (current LTS is fine).
- **Android tooling**: Android Studio, an **Android emulator** or a **phone with USB debugging**, and a working `JAVA_HOME`/SDK (same as any React Native Android build).

### Step 1 — Put a **correct** `best-fp16.tflite` in the app (must match `best.pt`)

The app reads **`assets/model/best-fp16.tflite`**. If that file was copied from the wrong run or export failed silently, **`golden_inference.py` will show boxes on `.pt` but zero on `.tflite`** — the Android app will behave the same way.

**Recommended (export + copy + parity check in one step):** from the repo root, with the same Python venv you use for YOLOv5 (TensorFlow + torch + opencv):

```powershell
python scripts/export_tflite_from_best.py
```

Defaults: **`--weights`** = `../yolov5_80_20/runs/icdas_benchmark_80_20/yolov5s_benchmark/weights/best.pt`, output = **`assets/model/best-fp16.tflite`**, then runs **`golden_inference.py`** on the same image for **both** `.pt` and `.tflite`. Exit code **2** means *PyTorch found boxes but TFLite did not* (export/TensorFlow issue — see links printed by the script).

Override paths if needed:

```powershell
python scripts/export_tflite_from_best.py --weights "D:\path\to\best.pt" --fixture "D:\path\to\test.jpg"
```

**Manual export** (if you prefer not to use the script): export needs **TensorFlow** (YOLOv5 pulls **`tensorflow-cpu<=2.15.1`** automatically). On Windows, TensorFlow’s paths are very long — see **[TFLite export on Windows](#tflite-export-on-windows-failed-tensorflow-install--errno-2)** if install fails.

```bash
cd ../ML_Training/yolov5
python export.py --weights ../../yolov5_80_20/runs/icdas_benchmark_80_20/yolov5s_benchmark/weights/best.pt --include tflite --imgsz 640 --device cpu
```

Export writes **`best-fp16.tflite`** next to **`best.pt`**. Copy that `.tflite` to **`assets/model/best-fp16.tflite`**, then verify:

```bash
python scripts/golden_inference.py --model assets/model/best-fp16.tflite --img path/to/fixture.jpg --out scripts/golden-output.json
```

**Icons and splash:** `app.json` points at **`assets/icon.png`**, **`assets/splash.png`**, and **`assets/adaptive-icon.png`**. Only **`best-fp16.tflite`** belongs under **`assets/model/`**. After changing icons, run **`npx expo run:android`** again.

### Step 1b — Optional: use **PyTorch `best.pt`** from the app

React Native **cannot** run PyTorch inside the app binary. For **the same detections as `golden_inference.py` on `best.pt`**, run a small **Flask server on your PC** and point the app at it:

1. Install Flask once: `pip install flask` (in your thesis `.venv`).
2. From the repo root:

   ```powershell
   python scripts/pytorch_infer_server.py --weights "..\yolov5_80_20\runs\icdas_benchmark_80_20\yolov5s_benchmark\weights\best.pt"
   ```

3. Create **`.env`** (see **`.env.example`**) and set:

   - **Android emulator:** `EXPO_PUBLIC_PYTORCH_SERVER=http://10.0.2.2:8765`
   - **Physical phone (same Wi‑Fi as PC):** `EXPO_PUBLIC_PYTORCH_SERVER=http://YOUR_PC_LAN_IP:8765`

4. Restart Metro (`npx expo start --dev-client`).

**Precedence:** `EXPO_PUBLIC_SKIP_ML=1` → demo chips; else `EXPO_PUBLIC_PYTORCH_SERVER` → PC PyTorch; else on-device TFLite.

### Step 2 — Install JavaScript dependencies

```bash
npm install
```

### Step 3 — Generate the Android native project

```bash
npx expo prebuild --platform android
```

With git initialized, Expo may still ask to continue with uncommitted changes — answer **yes**, or commit first.

### Step 4 — Device or emulator

See the original checklist in the thesis copy: Android Studio Device Manager, USB debugging, `adb devices`.

### Step 5 — Build and launch

```powershell
npx expo run:android
```

Then **`npx expo start --dev-client`** in a second terminal.

**Important:** You **cannot** use Expo Go. Use a **development build** because of **`react-native-fast-tflite`**.

---

## Fast UI work (no Gradle every time)

1. Build once with **`npx expo run:android`**.
2. **`npx expo start --dev-client`** for JS reloads.
3. **`.env`:** `EXPO_PUBLIC_SKIP_ML=1` for demo chips without TFLite.

---

## TFLite export on Windows

See the full **[TFLite export on Windows](#tflite-export-on-windows-failed-tensorflow-install--errno-2)** section in the thesis workspace README or enable long paths / use WSL2 / short venv path as documented there.

---

## If something fails

| Problem | What to try |
|--------|--------------|
| `expo prebuild` asks about git | Run `git init`, commit, or answer **yes** to continue |
| “Model invalid” / inference errors | Confirm **`best-fp16.tflite`** is exported from **`best.pt`** |
| Build errors about Android SDK | Open **`android/`** in Android Studio once; install suggested SDK components |
| Gradle slow first time | Normal |

---

## Extra scripts

```bash
python scripts/dump_tflite_io.py --model assets/model/best-fp16.tflite
python scripts/golden_inference.py --model assets/model/best-fp16.tflite --img path/to/fixture.jpg --out scripts/golden-output.json
```
