import { lazy, useSyncExternalStore, type ComponentType } from "react";

/**
 * Pages whose code is on its way. React keeps the page in front of the student until the next one is ready, which on a
 * slow phone looks as if the tap did nothing, so Layout shows a bar while this is true. Not for the first moments: a
 * page that comes at once needs no sign.
 */
const AFTER_MS = 250;
let coming = 0,
  late = false;
const subs = new Set<() => void>();
const tell = (v: boolean) => {
  if (late === v) return;
  late = v;
  subs.forEach((f) => f());
};

export async function follow<T>(load: Promise<T>): Promise<T> {
  coming++;
  const timer = setTimeout(() => tell(true), AFTER_MS);
  try {
    return await load;
  } finally {
    clearTimeout(timer);
    if (--coming === 0) tell(false);
  }
}

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
export const usePageLoading = () =>
  useSyncExternalStore(
    subscribe,
    () => late,
    () => false,
  );

/** A page that loads when it is first opened. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- as React's own `lazy` takes any props
export const page = <T extends ComponentType<any>>(load: () => Promise<{ default: T }>) => lazy(() => follow(load()));
