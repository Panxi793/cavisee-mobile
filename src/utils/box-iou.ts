/** Intersection-over-union for axis-aligned boxes (xyxy, pixel space). */

export const boxIou = (a: readonly [number, number, number, number], b: readonly [number, number, number, number]): number => {
  const x1 = Math.max(a[0], b[0]);
  const y1 = Math.max(a[1], b[1]);
  const x2 = Math.min(a[2], b[2]);
  const y2 = Math.min(a[3], b[3]);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const ar = Math.max(0, a[2] - a[0]) * Math.max(0, a[3] - a[1]);
  const br = Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
  return inter / (ar + br - inter + 1e-16);
};
