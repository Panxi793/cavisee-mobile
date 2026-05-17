import { withInferenceMutex } from "../src/utils/inference-mutex";

describe("withInferenceMutex", () => {
  it("runs critical sections one after another", async () => {
    const order: string[] = [];
    const slow = withInferenceMutex(async () => {
      order.push("a-start");
      await new Promise((r) => setTimeout(r, 20));
      order.push("a-end");
      return 1;
    });
    const fast = withInferenceMutex(async () => {
      order.push("b-start");
      return 2;
    });
    const [x, y] = await Promise.all([slow, fast]);
    expect(x).toBe(1);
    expect(y).toBe(2);
    const aStart = order.indexOf("a-start");
    const aEnd = order.indexOf("a-end");
    const bStart = order.indexOf("b-start");
    expect(aStart).toBeLessThan(aEnd);
    expect(aEnd).toBeLessThan(bStart);
  });
});
