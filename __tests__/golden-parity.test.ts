import * as fs from "fs";

import * as path from "path";

/**
 * Drop `golden-output.json` in `__tests__/fixtures/` (from `scripts/golden_inference.py`)
 * to validate exported JSON shape when you have a real TFLite + fixture image.
 */

const fixturePath = path.join(__dirname, "fixtures", "golden-output.json");

const hasFixture = fs.existsSync(fixturePath);

(hasFixture ? describe : describe.skip)("golden parity fixture", () => {
  it("parses exported Python golden format", () => {
    expect(fs.existsSync(fixturePath)).toBe(true);

    const raw = fs.readFileSync(fixturePath, "utf8");

    const data = JSON.parse(raw) as {

      detections?: { xyxy?: number[]; conf?: number; cls?: number }[];

    };

    expect(Array.isArray(data.detections)).toBe(true);

    expect(data.detections!.length).toBeGreaterThanOrEqual(0);

  });

});
