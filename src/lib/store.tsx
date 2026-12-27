import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { whenIdle } from "./idle";
import { STORAGE_KEY, type AppState } from "./state";
import { commit, forgetUnreadable, fromOtherTab, hasUnreadable, loadTracked, merge3, type SaveProblem } from "./tabs";

interface Store {
  state: AppState;
  /** Mutate a copy of the state. The copy is saved to this browser. */
  update: (fn: (draft: AppState) => void) => void;
  replace: (next: AppState) => void;
  /** Computes the next state from the latest one, after any edit still waiting to be applied (sync merges use it). */
  transform: (fn: (prev: AppState) => AppState) => void;
  /** Why the last change is only in this tab and not saved, or null. SaveNotice shows it on every page. */
  problem: SaveProblem | null;
  /** Goes on without a save that could not be read (the student has its file, or does not want it). */
  startFresh: () => void;
}

const StoreCtx = createContext<Store | null>(null);

/** The sync ledger and the keep-data request load when the browser is idle, never with the first page. */
let background: Promise<typeof import("./sync/background")> | null = null;
function afterSave(st: AppState) {
  background ??= new Promise((done) => whenIdle(() => done(import("./sync/background"))));
  void background
    .then((m) => m.onSaved(st))
    .catch(() => {
      /* chunk failed to load offline: try on the next save */ background = null;
    });
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadTracked);
  const [failed, setFailed] = useState<SaveProblem | null>(null);
  const [unreadable, setUnreadable] = useState(hasUnreadable);
  const problem = failed ?? (unreadable ? "unreadable" : null);
  // The state object already saved (or tried): never written twice. See lib/tabs.ts for how two tabs save. After a
  // failed save the next change tries again, with everything in it.
  const stored = useRef<AppState>(state);

  useEffect(() => {
    if (state === stored.current) return;
    const res = commit(state);
    setFailed(res.problem ?? null);
    const { merged } = res,
      final = merged ?? state;
    stored.current = final;
    // Another tab saved first: show the merged state, keeping any edit made here since (rebased onto it).
    if (merged) setState((prev) => (prev === state ? merged : merge3(state, prev, merged)));
    if (!res.problem) afterSave(final);
  }, [state]);

  // Keep two open tabs in step: take the other tab's save, merged with anything not yet saved here.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      let r: ReturnType<typeof fromOtherTab>;
      try {
        r = fromOtherTab(e.newValue);
      } catch {
        return; // a value we cannot read: keep what this tab has
      }
      const { was, theirs, needsSave } = r;
      if (!needsSave) stored.current = theirs;
      // Outside the updater, which React may run twice, the base moves only once.
      setState((prev) => (was && prev !== was ? merge3(was, prev, theirs) : theirs));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const update = useCallback((fn: (draft: AppState) => void) => {
    setState((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
  }, []);
  const replace = useCallback((next: AppState) => setState(next), []);
  const startFresh = useCallback(() => {
    forgetUnreadable();
    setUnreadable(false);
    setState((prev) => ({ ...prev })); // a new object, so what waited in this tab is saved now
  }, []);
  const transform = useCallback((fn: (prev: AppState) => AppState) => setState(fn), []);

  const store = useMemo(
    () => ({ state, update, replace, transform, problem, startFresh }),
    [state, update, replace, transform, problem, startFresh],
  );
  return <StoreCtx.Provider value={store}>{children}</StoreCtx.Provider>;
}

export function useStore(): Store {
  const s = use(StoreCtx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}
