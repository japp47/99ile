import { blankState, normalize, STORAGE_KEY, unknownFields, type AppState } from "./state";
import { fromRecords, mergeRecord, recKey, toRecords, type Rec, type SyncRecord } from "./sync/records";

/**
 * Saving safely when the site is open in two tabs. Each tab saves the whole state, so without care the last tab to
 * save wins and the other tab's edits are lost. This works like booking a seat:
 *
 * - Every save writes a version next to the state, and each tab remembers the version it last read or wrote (its
 *   base). A save checks that the stored version is still its base and writes in the same synchronous step
 *   (compare-and-set): localStorage calls are synchronous, so nothing in this tab runs in between.
 * - If another tab saved in between, nothing is overwritten: the two copies are merged record by record against
 *   the base (a three-way merge), so each tab's edits are kept, then the result is written and shown in this tab.
 * - When the other tab's save arrives (a storage event) while this tab has an unsaved edit, the same merge runs.
 *
 * Web Locks were considered and left out: a browser may cache localStorage per process and copy writes across
 * later, so a lock would not make the check stronger, only slower. Merging whenever a difference shows up is what
 * keeps both tabs' edits.
 */

export const VERSION_KEY = "cat-prep-hub-ver";

type Recs = Map<string, Rec>;
const byKey = (st: AppState): Recs => new Map(toRecords(st).map((r) => [recKey(r), r]));
const same = (a?: Rec, b?: Rec) =>
  (a === undefined) === (b === undefined) && (a === undefined || JSON.stringify(a.data) === JSON.stringify(b!.data));

/**
 * Three-way merge of two copies that both started from `base`. A record only one side changed takes that side's
 * version (including a deletion). A record both sides changed is merged by its kind's rule (more tries, the larger
 * minutes of a day…), with this tab's copy counted as the later edit; a deletion against an edit keeps the edit.
 */
export function merge3(base: AppState, ours: AppState, theirs: AppState): AppState {
  if (ours === base) return theirs;
  if (theirs === base) return ours;
  const B = byKey(base),
    O = byKey(ours),
    T = byKey(theirs);
  const out: Rec[] = [];
  new Set([...O.keys(), ...T.keys(), ...B.keys()]).forEach((k) => {
    const b = B.get(k),
      o = O.get(k),
      t = T.get(k);
    let r: Rec | undefined;
    if (same(o, b)) r = t;
    else if (same(t, b)) r = o;
    else if (o && t)
      r = mergeRecord(
        { ...t, updatedAt: 1, deleted: false } as SyncRecord,
        { ...o, updatedAt: 2, deleted: false } as SyncRecord,
      );
    else r = o ?? t;
    if (r) out.push({ kind: r.kind, id: r.id, data: r.data });
  });
  const merged = fromRecords(out);
  merged.redoSeeded = ours.redoSeeded;
  merged.lrRedoSeeded = ours.lrRedoSeeded;
  return Object.assign(merged, unknownFields(ours), unknownFields(theirs));
}

let counter = 0;
const tab = Math.random().toString(36).slice(2, 8);
const nextVersion = () => `${Date.now()}-${tab}-${++counter}`;
const readVersion = () => {
  try {
    return localStorage.getItem(VERSION_KEY) ?? "";
  } catch {
    return "";
  }
};

/** What this tab last read or wrote: the base of the next three-way merge. */
let base: { ver: string; st: AppState } | null = null;
let opened: AppState | undefined;

/** Where a save that cannot be read is put aside, whole, so nothing here ever writes over the only copy. */
export const UNREADABLE_KEY = STORAGE_KEY + "-unreadable";
/** The unreadable save itself while there was no room to put it aside: until the student decides, nothing is saved. */
let onlyCopy: string | null = null;

/** Loads the state at startup and remembers it as this tab's base. */
export function loadTracked(): AppState {
  let raw: string | null = null,
    st: AppState | undefined;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
    if (raw) st = normalize(JSON.parse(raw));
  } catch {
    if (raw !== null) putAside(raw); // damaged; with storage blocked there is nothing to keep
  }
  st ??= blankState();
  base = { ver: readVersion(), st };
  opened = st;
  return st;
}

function putAside(raw: string) {
  try {
    localStorage.setItem(UNREADABLE_KEY, raw);
    onlyCopy = null;
  } catch {
    onlyCopy = raw;
  }
}

/** True while a save that could not be read waits for the student to download or drop it, also after a reload. */
export function hasUnreadable(): boolean {
  return unreadableSave() !== null;
}

/** The text of a save that could not be read, to download, or null when there is none. */
export function unreadableSave(): string | null {
  if (onlyCopy !== null) return onlyCopy;
  try {
    return localStorage.getItem(UNREADABLE_KEY);
  } catch {
    return null;
  }
}

/** The student has the file, or does not want it: it is dropped and saving goes on. */
export function forgetUnreadable() {
  onlyCopy = null;
  try {
    localStorage.removeItem(UNREADABLE_KEY);
  } catch {
    /* blocked: there is no copy either */
  }
}

/** The state this tab last read or wrote. */
export const baseState = () => base?.st;
/** The state exactly as it was read when this page opened: the sync ledger is checked against it once. */
export const openedState = () => opened;

/** Why a save failed: no room left, storage switched off (private browsing), or an unreadable save in the way. */
export type SaveProblem = "full" | "blocked" | "unreadable";

export interface Saved {
  problem?: SaveProblem;
  merged?: AppState;
}

/** The other tab's copy, and whether it lacks fields this version writes. */
function readOther(raw: unknown, ours: AppState): { st: AppState; older: boolean } {
  const older = !!raw && typeof raw === "object" && (Object.keys(ours) as (keyof AppState)[]).some((k) => !(k in raw));
  // Every save writes every field, so one that is missing was saved by a tab from before the field existed. That is
  // no reason to empty it here.
  return { st: normalize(older ? { ...ours, ...raw } : raw), older };
}

/** The copy another tab left in storage; this tab's own base when it cannot be read. */
function onDisk(ours: AppState): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? readOther(JSON.parse(raw), ours).st : blankState();
  } catch {
    return ours;
  }
}

/** Full and blocked throw the same error in some browsers: with our data readable in there, it is full. */
function whyNot(): SaveProblem {
  try {
    return localStorage.getItem(STORAGE_KEY) ? "full" : "blocked";
  } catch {
    return "blocked";
  }
}

/**
 * Saves `next`. If another tab saved since this tab's base, merges first and returns the merged state, which the
 * caller shows instead (rebasing any edit made meanwhile).
 */
export function commit(next: AppState): Saved {
  if (onlyCopy !== null) return { problem: "unreadable" };
  const b = base ?? { ver: readVersion(), st: next };
  let out = next,
    merged: AppState | undefined;
  if (readVersion() !== b.ver) {
    out = merge3(b.st, next, onDisk(b.st));
    merged = out;
  }
  try {
    const ver = nextVersion();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(out));
    localStorage.setItem(VERSION_KEY, ver);
    base = { ver, st: out };
    return { merged };
  } catch {
    return { problem: whyNot(), merged };
  }
}

/**
 * Another tab saved (a storage event): its copy becomes this tab's base. The caller shows `theirs` when it had nothing
 * unsaved (its state is still `was`), and merges its own edits in otherwise. `needsSave` when the other tab runs an
 * older version of the site and dropped a field, so storage has to be written again. Throws on text it cannot read.
 */
export function fromOtherTab(raw: string): { was?: AppState; theirs: AppState; needsSave: boolean } {
  const was = base?.st;
  const { st, older } = readOther(JSON.parse(raw), was ?? blankState());
  base = { ver: readVersion(), st };
  return { was, theirs: st, needsSave: older };
}
