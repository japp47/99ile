import { phaseIn } from "../../data/exam";
import { paperPdf, sectionPage } from "../../data/papers";
import { diffDays, dow } from "../../lib/date";
import type { Block, DayTemplate, Link, PlanCtx } from "../types";
import { PRACTICE_PAPERS, REAL_PAPERS } from "../varc/plan";

/**
 * DILR's day plan (F22, D56, D82): LR and DI sets from this site, the drills, and from the Build phase timed DILR
 * sections of past papers. A block's `go` is the on-site action its button opens: "lr-next" is the next LR set in the
 * practice order, "di-next" the next DI set (then a past CAT DI set, then a retake), both resolved from the student's
 * attempts (planner/go.ts).
 *
 * Pace: one set a day, done properly (the set, then as long again on its solution), LR and DI by turns. More time goes
 * to the solution, a guide and past CAT sets, and only on Sunday to a second set of ours. It used to be about nine LR sets a week and DI every day for a fortnight, which ran
 * through the library in about six weeks (audit, 26 Dec 2026). A set that went wrong comes back at the weekend.
 *
 * DI follows the DILR page's start path: Foundation weeks 1 to 3 are LR only; weeks 4 and 5 give DI four days of the
 * seven; from week 6, and in Build and Apply, Monday, Wednesday and Friday are DI days (about three a week, CAT's
 * share); the Mock phase has one of each on weekdays; Taper alternates.
 */

type Opt = Partial<Block>;
const B = (
  id: string,
  name: string,
  m: number,
  mm: number,
  pri: number,
  ord: number,
  desc: string,
  links: Link[],
  x?: Opt,
): Block => ({ id, name, m, mm, pri, ord, desc, links, ...x });

const PRACTICE: Link = ["DILR practice", "/dilr/practice"];
const GUIDES: Link = ["LR guides", "/dilr"];
const DI_PRACTICE: Link = ["DI practice", "/dilr/practice?half=di"];
const DI_GUIDES: Link = ["DI guides", "/dilr?guide=di-chart"];

const setOfDay = (m: number, mm: number, ord: number, two = false): Block =>
  B(
    "lrset",
    two ? "Two LR sets" : "LR set of the day",
    m,
    mm,
    1,
    ord,
    two
      ? "The next two sets in the practice list, each within its target time, then the two-minute post-mortem for each."
      : "The next set in the practice list, within its target time, then the two-minute post-mortem and as long again on the solution.",
    [PRACTICE, GUIDES],
    { go: "lr-next" },
  );
/** From the past CAT lists on the DILR page (about 125 sets since 2017): more practice that uses none of the library. */
const pastSet = (ord: number): Block =>
  B(
    "x-past",
    "A past CAT set, timed",
    20,
    15,
    0,
    ord,
    "One set from the lists on the DILR page, easiest first: 15 to 20 minutes, then its solution.",
    [["Past CAT sets", "/dilr?tab=practice"]],
    { go: "/dilr?tab=practice" },
  );
/** For a Sunday with time to spare: a second LR set, or one LR set beside the day's DI set. */
const anotherSet = (ord: number, diDay: boolean): Block =>
  B(
    "x-lrset",
    diDay ? "An LR set as well" : "A second LR set",
    15,
    12,
    0,
    ord,
    "Only if the first is fully reviewed: one set understood is worth more than two finished.",
    [PRACTICE, GUIDES],
    { go: "lr-next" },
  );

const diSet = (m: number, mm: number, ord: number): Block =>
  B(
    "diset",
    "DI set of the day",
    m,
    mm,
    1,
    ord,
    "The next data interpretation set: read the units and the base of every number first, calculate only as exactly as the options need, then study the solution.",
    [DI_PRACTICE, DI_GUIDES],
    { go: "di-next" },
  );
/** One LR set and one DI set, for the Mock phase's weekdays. */
const lrAndDi = (lrM: number, lrMm: number, diM: number, diMm: number): Block[] => [
  setOfDay(lrM, lrMm, 1),
  diSet(diM, diMm, 2),
];

/** The drill rotates through the week; Saturday's is a Replay, a set solved clue by clue on a board that counts what is left. */
function drill(d: string, ord: number): Block {
  if (dow(d) === 6)
    return B(
      "drill",
      "Replay a set",
      10,
      6,
      2,
      ord,
      "Mark the board after each clue and see how many arrangements are still possible.",
      [["Replay", "/practice/replay"]],
      { go: "/practice/replay" },
    );
  const k = dow(d) % 3;
  if (k === 1)
    return B(
      "drill",
      "Clue translator",
      5,
      3,
      2,
      ord,
      "Eight clues, each read onto a small board; any misreading is named.",
      [["Clue translator", "/practice/clues"]],
      { go: "/practice/clues" },
    );
  if (k === 2)
    return B(
      "drill",
      "Must, could, cannot",
      5,
      3,
      2,
      ord,
      "Sort six statements across a solved set's seatings.",
      [["Must, could, cannot", "/practice/must-could"]],
      { go: "/practice/must-could" },
    );
  return B(
    "drill",
    "First move",
    5,
    3,
    2,
    ord,
    "Pick where to start a set and see how many ways each clue leaves open.",
    [["First move", "/practice/first-move"]],
    { go: "/practice/first-move" },
  );
}

const retake = (ord: number): Block =>
  B(
    "retake",
    "Retake a set you got wrong",
    15,
    10,
    3,
    ord,
    "Without the walkthrough, then compare your first move with the post-mortem. LR redo questions due today go first.",
    [["Redo queue", "/practice/redo"], PRACTICE],
    { go: "/practice/redo" },
  );
const guide = (ord: number): Block =>
  B(
    "x-guide",
    "Read one LR guide",
    15,
    10,
    0,
    ord,
    "One set type's guide: what to draw, where to start, the traps. Then try its worked example.",
    [GUIDES],
  );

function nextPaper(list: string[], ctx: PlanCtx): string | null {
  const done = new Set(ctx.mocks.filter((m) => m.sec === "DILR").map((m) => m.n.trim().toLowerCase()));
  return list.find((p) => !done.has(p.toLowerCase())) ?? null;
}
function paper(list: string[], label: string, ord: number, ctx: PlanCtx): Block {
  const p = nextPaper(list, ctx);
  if (!p)
    return B(
      "paper",
      "Mock DILR section, timed",
      40,
      40,
      1,
      ord,
      "You have done every paper in this set. Take a DILR sectional from your mock series instead.",
      [PRACTICE],
      { kind: "paper", paper: "", pkind: "Sectional" },
    );
  const pdf = paperPdf(p),
    page = pdf ? undefined : sectionPage(p, "DILR");
  return B(
    "paper",
    label + ": " + p,
    40,
    40,
    1,
    ord,
    "Only the DILR section, 40 minutes, timed. Read every set first and pick two or three before solving. Log your score when you finish.",
    [
      ...(pdf ? [["Download the paper", pdf] as Link] : page ? [["The DILR section (2IIM)", page] as Link] : []),
      PRACTICE,
    ],
    { kind: "paper", paper: p, pkind: "Past paper" },
  );
}
const analysis = (ord: number): Block =>
  B(
    "analysis",
    "Analyse that section",
    20,
    15,
    2,
    ord,
    "For each set: was it the right pick, what was the first move, and what cost time. Add the misses to the Error log.",
    [["Error log", "/errors"]],
  );

export function dilrTemplate(d: string, ctx: PlanCtx): DayTemplate {
  const info = phaseIn(ctx.road, d);
  if (info.kind !== "phase") return { base: [], extra: [] };
  // A head start keeps Foundation's days, at whatever time the student gives it.
  const ph = info.phase.id || 1,
    g = dow(d),
    we = g === 0 || g === 6;
  // Timed past-paper sections every other Saturday in Build, every Saturday from Apply.
  const fortnight = Math.floor(diffDays(info.phase.start, d) / 7) % 2 === 1;
  // Week of the phase, from 1; and the weekdays that carry a DI set once DI is part of the routine.
  const week = Math.floor(diffDays(info.phase.start, d) / 7) + 1,
    diDay = g === 1 || g === 3 || g === 5;

  // One set a day: DI on its days, LR on the others, then the drill; at the weekend a set that went wrong comes back.
  const day = (di: boolean, again: boolean, extra: Block[]): DayTemplate => ({
    base: [di ? diSet(30, 15, 1) : setOfDay(35, 12, 1), drill(d, 2), ...(again ? [retake(3)] : [])],
    extra: [...extra, ...(g === 0 ? [anotherSet(5, di)] : []), pastSet(6)],
  });
  if (ph === 1) {
    // The first week has nothing to take again yet, so its weekend reads a guide instead.
    if (diffDays(ctx.road.start, d) < 7) return day(false, false, [guide(3)]);
    if (week <= 3) return day(false, we, [guide(4)]);
    // Weeks 4 and 5: DI basics, four days of the seven.
    if (week <= 5) return day(diDay || g === 0, we, [guide(4)]);
    return day(diDay, we, [guide(4)]);
  }
  if (ph === 2) {
    if (g === 6 && fortnight) return { base: [paper(PRACTICE_PAPERS, "Past paper", 1, ctx), analysis(2)], extra: [] };
    return day(diDay, we, we ? [guide(4)] : []);
  }
  if (ph === 3) {
    if (g === 6) return { base: [paper(REAL_PAPERS, "Past paper", 1, ctx), analysis(2)], extra: [] };
    return day(diDay, we, we ? [] : [retake(3)]);
  }
  if (ph === 4) {
    if (g === 0) return { base: [analysis(1)], extra: [retake(2)] };
    if (we) return { base: [setOfDay(25, 15, 1, true), drill(d, 2)], extra: [] };
    return { base: [...lrAndDi(12, 10, 15, 12), drill(d, 3)], extra: [] };
  }
  // Taper: one short set a day, LR and DI by turns.
  const errrev = B(
    "errrev",
    "Error log review",
    10,
    5,
    2,
    2,
    "Your DILR entries: say the right first move, or the right base, before you read it.",
    [["Error log", "/errors"]],
  );
  return { base: [g % 2 ? diSet(15, 10, 1) : setOfDay(15, 10, 1), errrev], extra: [] };
}

export { DILR_PHASE_TEXT } from "./phases";
