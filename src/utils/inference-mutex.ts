/** Ensures only one native TFLite pipeline runs at a time (overlapping `model.run` can hang). */
let gate: Promise<void> = Promise.resolve();

export const withInferenceMutex = async <T>(fn: () => Promise<T>): Promise<T> => {
  const prev = gate;
  let release!: () => void;
  gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await prev;
  try {
    return await fn();
  } finally {
    release();
  }
};
