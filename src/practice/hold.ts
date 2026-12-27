import { diffDays } from "../lib/date";
import { SITE_URL } from "../lib/domain";
import type { HoldRun } from "../lib/state";
import { dailyPick } from "./daily";
import { contentHash, type CrItem, type RcOption, type RcSet } from "./types";

/**
 * Hold or Switch (F113, docs/design/hold-or-switch.md): the student answers, then reads a short case against that
 * answer and decides. A right answer meets the case for the most tempting trap, which cheats in one place; a wrong one
 * meets the case for the right answer, which plays fair. The cases are content (docs/content/hold-cases.md); this file
 * decides which case is shown, whether the cheat was found, and what the decision was worth. No network, no AI.
 */

export interface HoldCase {
  /** "cr:<id>", or "rc:<set>:<question from 0>": the same keys the redo queue uses. */
  k: string;
  /** Fingerprint of the question the cases were written for (`holdVersion`). */
  v: string;
  /** The wrong option that tempts most, from 0. */
  trap: number;
  /** The case for the trap. `cheat` is the piece of `t` that is not true or does not follow; all the rest holds. */
  lure: { t: string; cheat: string; why: string };
  /** The case for the right answer, true throughout. */
  fair: string;
  /** One line a reader needs when only one paragraph of a passage is shown. */
  ctx?: string;
  since?: string;
}

/** A question as this page shows it, whichever bank it comes from. */
export interface HoldQuestion {
  k: string;
  text: string;
  stem: string;
  options: RcOption[];
  answer: number;
  /** What settles it, quoted from the text and marked in the result (RC). */
  lines: string[];
  /** The one rule to take away (critical reasoning). */
  rule?: string;
  /** Where the paragraph comes from (RC). */
  from?: { set: string; title: string; para: number; paras: number };
}

export function crQuestion(c: CrItem): HoldQuestion {
  return {
    k: "cr:" + c.id,
    text: c.stimulus,
    stem: c.question,
    options: c.options,
    answer: c.answer,
    lines: [],
    rule: c.takeaway,
  };
}

/** An RC question with the one paragraph that settles it. */
export function rcQuestion(s: RcSet, qi: number): HoldQuestion {
  const q = s.questions[qi],
    p = q.proof[0];
  return {
    k: `rc:${s.id}:${qi}`,
    text: s.paras[p],
    stem: q.stem,
    options: q.options,
    answer: q.answer,
    lines: (q.lines ?? []).filter((l) => s.paras[p].includes(l)),
    from: { set: s.id, title: s.title, para: p + 1, paras: s.paras.length },
  };
}

/** The set and question of an RC case's key. */
export function rcRef(k: string): { set: string; qi: number } | null {
  const m = /^rc:(.+):(\d+)$/.exec(k);
  return m ? { set: m[1], qi: +m[2] } : null;
}

/** Changes when the question does, so a case is never shown against a question it was not written for. */
export const holdVersion = (q: HoldQuestion) => contentHash([q.text, q.stem, q.options.map((o) => o.t), q.answer]);

/** The case shown against a pick: which option it argues for, and where it cheats (never told to the student yet). */
export interface Shown {
  option: number;
  t: string;
  cheat: [from: number, to: number] | null;
  why?: string;
}

export function caseAgainst(c: HoldCase, q: HoldQuestion, pick: number): Shown {
  return pick === q.answer
    ? { option: c.trap, t: c.lure.t, cheat: cheatRange(c.lure.t, c.lure.cheat), why: c.lure.why }
    : { option: q.answer, t: c.fair, cheat: null };
}

/** A case's words, as the student taps them. */
export const caseWords = (t: string) => t.trim().split(/\s+/);

/** Which words the cheat covers, both ends included, or null when the piece is not in the text. */
export function cheatRange(t: string, cheat: string): [number, number] | null {
  const at = t.indexOf(cheat);
  if (at < 0) return null;
  const from = t.slice(0, at).split(/\s+/).filter(Boolean).length;
  return [from, from + caseWords(cheat).length - 1];
}

/** A tap counts on the cheat, or on the word on either side of it: a finger on a phone is not a scalpel. */
export const hits = (range: [number, number] | null, word: number | undefined) =>
  !!range && word !== undefined && word >= range[0] - 1 && word <= range[1] + 1;

export type Outcome = "kept" | "lost" | "rescued" | "stuck";
/** kept: right and held. lost: right, then talked out of it. rescued: wrong, then switched. stuck: wrong and held. */
export const outcomeOf = (r: Pick<HoldRun, "was" | "ok">): Outcome =>
  r.was ? (r.ok ? "kept" : "lost") : r.ok ? "rescued" : "stuck";
export const marksOf = (r: Pick<HoldRun, "ok">) => (r.ok ? "+3" : "−1");

export interface Rate {
  n: number;
  of: number;
}
/** How often right answers were kept and wrong ones let go, on the first try at each question: a repeat is remembered. */
export function holdTally(runs: HoldRun[]): { kept: Rate; left: Rate; found: Rate } {
  const seen = new Set<string>(),
    t = { kept: { n: 0, of: 0 }, left: { n: 0, of: 0 }, found: { n: 0, of: 0 } };
  for (const r of runs) {
    if (seen.has(r.k)) continue;
    seen.add(r.k);
    const side = r.was ? t.kept : t.left;
    side.of++;
    if (r.ok) side.n++;
    if (r.was && r.ok) {
      t.found.of++;
      if (r.found) t.found.n++;
    }
  }
  return t;
}

/** The two numbers mean something once there are this many first tries behind them. */
export const HOLD_ENOUGH = 5;

/** One thing to do about the pattern: about the side that is going worse, and only once it has gone wrong twice. */
export function holdAdvice({ kept, left }: { kept: Rate; left: Rate }): string {
  const gaveUp = kept.of - kept.n,
    clung = left.of - left.n;
  if (gaveUp >= 2 && gaveUp >= clung)
    return "You are talked out of right answers. Before you switch, find the words in the text that prove the other option.";
  if (clung >= 2)
    return "You hold on to wrong answers. When you cannot find a trick in the argument, that is the reason to switch.";
  return "You mostly hold when you should and move when you should. Keep looking for the trick before you decide.";
}

/** The first daily question's date: "Hold or Switch 1". Everyone gets the same question on the same date. */
export const HOLD_EPOCH = "2026-12-27";
export const holdNumber = (d: string) => Math.max(1, diffDays(HOLD_EPOCH, d) + 1);

export function holdOfDay(cases: HoldCase[], d: string): HoldCase {
  const id = dailyPick(
    cases.map((c) => ({ id: c.k, ...(c.since ? { since: c.since } : {}) })),
    d,
    "hold",
  )[0].id;
  return cases.find((c) => c.k === id)!;
}

/** Practice, in the order it is dealt: new questions first, then the lost ones and the rest, longest ago first. `avoid`, the passage of the day, waits. */
export function practiceOrder(cases: HoldCase[], runs: HoldRun[], avoid?: string): HoldCase[] {
  const last = new Map<string, HoldRun>();
  runs.forEach((r) => {
    const p = last.get(r.k);
    if (!p || r.d >= p.d) last.set(r.k, r);
  });
  const rank = (c: HoldCase) => {
    const r = last.get(c.k);
    return !r ? (avoid && rcRef(c.k)?.set === avoid ? 1 : 0) : r.ok ? 3 : 2;
  };
  return cases
    .map((c, i) => ({ c, i, rank: rank(c), d: last.get(c.k)?.d ?? "" }))
    .sort((a, b) => a.rank - b.rank || (a.d < b.d ? -1 : a.d > b.d ? 1 : a.i - b.i))
    .map((x) => x.c);
}

/** "held, found the trick, +3": what happened, with nothing about the question. */
export function holdLine(r: HoldRun): string {
  const what: Record<Outcome, string> = {
    kept: r.found ? "held, found the trick" : "held, missed the trick",
    lost: "got talked out of a right answer",
    rescued: "switched, and was right to",
    stuck: "held on to a wrong answer",
  };
  return `${what[outcomeOf(r)]}, ${marksOf(r)}`;
}

export const HOLD_LINK = SITE_URL + "/hold?ref=hold";
/** The line a student sends to a friend. It gives nothing away, so the friend can still play. */
export const holdShare = (r: HoldRun, n: number) => `Hold or Switch ${n}: ${holdLine(r)}`;
