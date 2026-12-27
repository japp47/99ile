import { addDays } from "../lib/date";
import type { AppState } from "../lib/state";
import { LR_CATALOG, RC_CATALOG } from "../practice/catalog.gen";
import { rcOfDay } from "../practice/daily";
import { nextDiSet, nextLrSet } from "../practice/lrorder";
import { shuffle } from "../practice/random";
import { isDi } from "../practice/types";
import { DI_LADDER } from "../sections/dilr/ladder";
import type { Block } from "../sections/types";
import { wanted } from "./auto";

/**
 * The on-site action of a plan block (D56): where its one button goes on Today, and what it says. A block can name it
 * (`go`); RC blocks open the RC of the day, then passages not tried yet; VA blocks open the daily VA drill; otherwise the block's first link
 * inside the site. Null when the block's work happens elsewhere (an article, a book, a course).
 */
export interface Go {
  to: string;
  label: string;
}

const VA_TYPES = new Set(["Para jumble", "Para summary", "Odd sentence out", "Sentence insertion"]);
const NAMED: Record<string, string> = {
  "/practice/clues": "Start the clue translator",
  "/practice/must-could": "Start must, could, cannot",
  "/practice/first-move": "Start first move",
  "/practice/replay": "Open a replay set",
  "/practice/redo": "Open the redo queue",
  "/practice/article": "Make an RC set",
  "/dilr?tab=practice": "Choose a past CAT set",
};

/** A set done this recently is remembered, not solved, so it waits before it is offered again. */
const REST_DAYS = 21;
/**
 * Once every set is tried, the one worth taking again: the lowest score on its last try, the longest ago among equals,
 * and not one from the last three weeks unless there is nothing else. Null when the student has tried none.
 */
export function again<A extends { set: string; d: string; c: number; ans: unknown[] }>(
  attempts: A[],
  ids: Set<string>,
  today: string,
): A | null {
  const last = new Map<string, A>();
  attempts.forEach((a) => {
    if (ids.has(a.set)) last.set(a.set, a);
  });
  const all = [...last.values()],
    rested = all.filter((a) => a.d <= addDays(today, -REST_DAYS));
  const share = (a: A) => a.c / Math.max(1, a.ans.length);
  return (rested.length ? rested : all).sort((a, b) => share(a) - share(b) || a.d.localeCompare(b.d))[0] ?? null;
}
const LR_IDS = new Set(LR_CATALOG.filter((s) => !isDi(s.type)).map((s) => s.id)),
  RC_IDS = new Set(RC_CATALOG.map((s) => s.id));
const lastTime = (a: { c: number; ans: unknown[] }) => `last time ${a.c} of ${a.ans.length}`;

/**
 * An RC block: the RC of the day, unless this student had it in an earlier round of the series; then one they have not
 * tried (the same one all day), so two RCs in a block are two passages; and with the library done, the one that went
 * worst.
 */
function goRc(name: string, st: AppState, today: string): Go {
  const rc = rcOfDay(today),
    mine = st.rcAttempts.filter((a) => a.d === today && RC_IDS.has(a.set)),
    tried = new Set(st.rcAttempts.map((a) => a.set));
  const done = mine.find((a) => a.set === rc.id) ?? mine[mine.length - 1];
  if (done && mine.length >= wanted(name))
    return {
      to: `/practice/rc/${done.set}?review=${done.id}`,
      label: done.set === rc.id ? "Review the RC of the day" : "Review today's RC",
    };
  if (!tried.has(rc.id)) return { to: `/practice/rc/${rc.id}`, label: "Start the RC of the day" };
  const next = shuffle(
    RC_CATALOG.filter((s) => !tried.has(s.id)),
    today,
  )[0];
  if (next) return { to: `/practice/rc/${next.id}`, label: `Start ${next.title}` };
  const a = again(st.rcAttempts, RC_IDS, today)!;
  return {
    to: `/practice/rc/${a.set}`,
    label: `Retake ${RC_CATALOG.find((s) => s.id === a.set)!.title}, ${lastTime(a)}`,
  };
}

export function goFor(
  b: Pick<Block, "go" | "ptype" | "links"> & { name?: string },
  st: AppState,
  today: string,
): Go | null {
  if (b.go === "lr-next") {
    const s = nextLrSet(st.lrAttempts);
    if (s) return { to: `/practice/lr/${s.id}`, label: `Start ${s.title}` };
    const a = again(st.lrAttempts, LR_IDS, today);
    return a
      ? {
          to: `/practice/lr/${a.set}`,
          label: `Retake ${LR_CATALOG.find((x) => x.id === a.set)!.title}, ${lastTime(a)}`,
        }
      : { to: "/dilr/practice", label: "Choose a set to retake" };
  }
  if (b.go === "di-next") {
    // Our next DI set; when every one is tried, the next past CAT set on the ladder the student has not ticked; then a
    // retake from the redo queue (D82). The block never opens nothing.
    const s = nextDiSet(st.lrAttempts);
    if (s) return { to: `/practice/lr/${s.id}`, label: `Start ${s.title}` };
    const past = DI_LADDER.find(([id]) => !st.ticks[id]);
    if (past) return { to: past[2], label: `Open ${past[3].split(". ")[0]}: ${past[1].replace(/^\d+\.\s*/, "")}` };
    return { to: "/practice/redo", label: "Retake a DI set from the redo queue" };
  }
  if (b.go) return { to: b.go, label: NAMED[b.go] ?? "Open" };
  if (b.ptype === "RC") return goRc(b.name ?? "", st, today);
  if (b.ptype && VA_TYPES.has(b.ptype)) return { to: "/practice/va", label: "Start the daily VA drill" };
  if (b.ptype === "Critical reasoning") return { to: "/practice/cr", label: "Start a critical reasoning drill" };
  const inside = b.links.find(([, u]) => u.startsWith("/"));
  return inside ? { to: inside[1], label: inside[0] } : null;
}
