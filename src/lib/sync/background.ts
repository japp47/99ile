import { hasProgress } from "../backup";
import { askToKeep } from "../keep";
import type { AppState } from "../state";
import { baseState, openedState } from "../tabs";
import { loadLedger, saveLedger, settleLedger, track } from "./ledger";

/**
 * Runs after saves, off the first page's critical path (loaded through whenIdle in store.tsx): updates the sync
 * ledger a moment after the last change, and once there is progress asks the browser to keep the data (F50).
 */
let timer: ReturnType<typeof setTimeout> | undefined;
let waiting: AppState | undefined;
let asked = false;

function note() {
  clearTimeout(timer);
  if (!waiting) return;
  // What storage holds now: another tab may have saved since the change this waited for.
  const st = baseState() ?? waiting;
  waiting = undefined;
  settleLedger(openedState());
  saveLedger(track(loadLedger(), st));
  if (!asked && hasProgress(st)) {
    asked = true;
    void askToKeep();
  }
}

export function onSaved(st: AppState) {
  waiting = st;
  clearTimeout(timer);
  timer = setTimeout(note, 1500);
}

// A row deleted just before the tab closes: noted now, or the next visit would take it for a lost one and restore it.
if (typeof window !== "undefined") window.addEventListener("pagehide", note);
