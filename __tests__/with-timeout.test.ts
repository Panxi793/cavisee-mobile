import { withTimeout } from "../src/utils/with-timeout";

describe("withTimeout", () => {
  it("returns resolved value when promise finishes in time", async () => {
    await expect(withTimeout(Promise.resolve(42), 5000, "test")).resolves.toBe(42);
  });

  it("rejects when promise is slower than ms", async () => {
    const slow = new Promise<number>((resolve) => setTimeout(() => resolve(1), 50));
    await expect(withTimeout(slow, 10, "slow")).rejects.toThrow(/slow timed out after 10 ms/);
  });
});
