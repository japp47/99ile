import { useCallback, useEffect, useState } from "react";

const EVENT = "cat-prep-pref";
/** The value kept under a key, or `initial` when there is none or it has another shape. */
export const readPref = <T>(full: string, initial: T): T => {
  try {
    const raw = localStorage.getItem(full);
    if (raw == null) return initial;
    const v = JSON.parse(raw) as unknown;
    if (initial === null) return v as T; // null stands for "not chosen yet": nothing to compare the value with
    // A value of another type (an older version's, or damaged) would break the screen that reads it.
    if (v === null || typeof v !== typeof initial || Array.isArray(v) !== Array.isArray(initial)) return initial;
    return typeof v === "object" && !Array.isArray(v) ? { ...initial, ...v } : (v as T);
  } catch {
    return initial;
  }
};

/**
 * Per-browser UI conveniences such as the open tab, a filter or the theme. Safe when storage is blocked.
 * Every hook using the same key stays in step, so changing the theme in Settings reaches the whole app at once, and
 * other open tabs too.
 */
export function usePref<T>(key: string, initial: T): [T, (v: T) => void] {
  const full = "cat-prep-pref:" + key;
  const [v, setV] = useState<T>(() => readPref(full, initial));
  useEffect(() => {
    const on = (e: Event) => {
      if ((e as CustomEvent<string>).detail === full) setV(readPref(full, initial));
    };
    // Another tab or the extension's panel changed it: storage events reach every other page of the site.
    const other = (e: StorageEvent) => {
      if (e.key === full || e.key === null) setV(readPref(full, initial));
    };
    window.addEventListener(EVENT, on);
    window.addEventListener("storage", other);
    return () => {
      window.removeEventListener(EVENT, on);
      window.removeEventListener("storage", other);
    };
    // initial is only a fallback for a missing value; it does not need to re-subscribe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full]);
  const set = useCallback(
    (nv: T) => {
      setV(nv);
      try {
        localStorage.setItem(full, JSON.stringify(nv));
      } catch {
        /* ignore */
      }
      window.dispatchEvent(new CustomEvent(EVENT, { detail: full }));
    },
    [full],
  );
  return [v, set];
}
