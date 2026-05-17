/** Rejects if `promise` does not settle within `ms` milliseconds (clears timer on success). */
export const withTimeout = async <T>(promise: Promise<T>, ms: number, label: string): Promise<T> => {
  let id: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    id = setTimeout(() => reject(new Error(`${label} timed out after ${ms} ms`)), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(id!);
  }
};
