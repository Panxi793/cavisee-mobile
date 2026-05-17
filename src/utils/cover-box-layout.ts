/** Map a box in original-image pixels to layout coords when the image uses `resizeMode="cover"`. */

export interface CoverLayoutRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export const xyxyToCoverLayoutRect = (
  xyxy: readonly [number, number, number, number],
  naturalW: number,
  naturalH: number,
  displayW: number,
  displayH: number,
): CoverLayoutRect | null => {
  if (naturalW <= 0 || naturalH <= 0 || displayW <= 0 || displayH <= 0) return null;
  const [x1, y1, x2, y2] = xyxy;
  const scale = Math.max(displayW / naturalW, displayH / naturalH);
  const scaledW = naturalW * scale;
  const scaledH = naturalH * scale;
  const offX = (displayW - scaledW) / 2;
  const offY = (displayH - scaledH) / 2;
  return {
    left: x1 * scale + offX,
    top: y1 * scale + offY,
    width: (x2 - x1) * scale,
    height: (y2 - y1) * scale,
  };
};
