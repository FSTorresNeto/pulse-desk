import { z } from "zod";

export function readStoredJson<T>(
  key: string,
  fallback: T,
  schema: z.ZodType<T>,
): T {
  const saved = localStorage.getItem(key);
  if (!saved) return fallback;

  try {
    const result = schema.safeParse(JSON.parse(saved));
    return result.success ? result.data : fallback;
  } catch {
    return fallback;
  }
}

export function writeStoredJson<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
