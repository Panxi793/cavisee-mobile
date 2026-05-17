Launcher art (required by app.json — must live HERE, not under model/):
  icon.png
  splash.png
  adaptive-icon.png

Weights only:
  model/best-fp16.tflite  (export from best.pt — see ../README.md)

Expo does not read icon/splash paths from model/; if those files were under model/, move them next to this README.
