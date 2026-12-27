/**
 * JSON in this browser's storage, for the small things kept beside the student's progress (drafts, a running timer, a
 * set being made). Reading and writing never throw: storage can be blocked or full, and every one of these can be done
 * without. What comes back is `unknown` on purpose, so each caller checks the shape it needs. The progress itself is
 * saved by lib/tabs.ts, which reports a failure.
 */
export function readJson(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

/** Keeps the value, or removes the key for null. */
export function writeJson(key: string, value: unknown): void {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* full or blocked */
  }
}
