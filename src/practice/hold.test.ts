import { describe, expect, it } from "vitest";
import crCases from "../../content/hold/cr.json";
import { blankState, normalize, type HoldRun } from "../lib/state";
import { addDays } from "../lib/date";
import {
  caseAgainst,
  caseWords,
  cheatRange,
  hits,
  HOLD_EPOCH,
  holdAdvice,
  holdLine,
  holdNumber,
  holdOfDay,
  holdShare,
  holdTally,
  holdVersion,
  outcomeOf,
  practiceOrder,
  rcRef,
  type HoldCase,
  type HoldQuestion,
} from "./hold";
import { historyDays } from "./history";
import { activityDays } from "./streak";

const opt = (t: string) => ({ t, why: "because" });
const q: HoldQuestion = {
  k: "cr:X",
  text: "Some text.",
  stem: "Which?",
  options: [opt("a"), opt("b"), opt("c"), opt("d")],
  answer: 1,
  lines: [],
};
const c: HoldCase = {
  k: "cr:X",
  v: holdVersion(q),
  trap: 3,
  lure: { t: "One two, three four five.", cheat: "three four", why: "It is not four." },
  fair: "Fair words.",
};
const run = (o: Partial<HoldRun>): HoldRun => ({
  id: "r" + Math.random(),
  d: "2026-12-28",
  k: "cr:X",
  mode: "daily",
  first: 1,
  last: 1,
  was: true,
  ok: true,
  secs: 20,
  ...o,
});

describe("Hold or Switch", () => {
  it("argues for the trap against a right answer, and for the answer against any wrong one", () => {
    expect(caseAgainst(c, q, 1)).toEqual({ option: 3, t: c.lure.t, cheat: [2, 3], why: c.lure.why });
    [0, 2, 3].forEach((p) => expect(caseAgainst(c, q, p)).toEqual({ option: 1, t: c.fair, cheat: null }));
  });

  it("finds the cheat's words, and forgives a tap on the word beside it", () => {
    expect(caseWords(c.lure.t)).toHaveLength(5);
    expect(cheatRange(c.lure.t, "One")).toEqual([0, 0]);
    expect(cheatRange(c.lure.t, "nowhere")).toBeNull();
    expect([0, 1, 2, 3, 4].map((w) => hits([2, 3], w))).toEqual([false, true, true, true, true]);
    expect(hits([2, 3], undefined)).toBe(false);
    expect(hits(null, 1)).toBe(false);
  });

  it("names what happened, and what it was worth, without a word about the question", () => {
    expect([run({}), run({ ok: false }), run({ was: false }), run({ was: false, ok: false })].map(outcomeOf)).toEqual([
      "kept",
      "lost",
      "rescued",
      "stuck",
    ]);
    expect(holdLine(run({ found: true }))).toBe("held, found the trick, +3");
    expect(holdLine(run({ ok: false }))).toBe("got talked out of a right answer, −1");
    expect(holdShare(run({ was: false }), 12)).toBe("Hold or Switch 12: switched, and was right to, +3");
  });

  it("counts right answers kept and wrong ones let go, on the first try only", () => {
    const t = holdTally([
      run({ k: "a", found: true }),
      run({ k: "b", ok: false }),
      run({ k: "b" }),
      run({ k: "c", was: false }),
      run({ k: "d", was: false, ok: false }),
    ]);
    expect(t).toEqual({ kept: { n: 1, of: 2 }, left: { n: 1, of: 2 }, found: { n: 1, of: 1 } });
  });

  it("speaks about the side that is going worse, once it has gone wrong twice", () => {
    const say = (k: number, kof: number, l: number, lof: number) =>
      holdAdvice({ kept: { n: k, of: kof }, left: { n: l, of: lof } });
    expect(say(1, 3, 1, 2)).toMatch(/^You are talked out/);
    expect(say(3, 3, 0, 2)).toMatch(/^You hold on to wrong/);
    expect(say(1, 4, 0, 2)).toMatch(/^You are talked out/);
    expect(say(3, 4, 1, 2)).toMatch(/^You mostly hold/);
  });
  it("numbers the days from the first one", () => {
    expect([HOLD_EPOCH, addDays(HOLD_EPOCH, 1), addDays(HOLD_EPOCH, 11)].map(holdNumber)).toEqual([1, 2, 12]);
  });

  it("gives everyone the same question on a day, and brings none back within two weeks", () => {
    const days = Array.from({ length: 120 }, (_, i) => holdOfDay(crCases, addDays(HOLD_EPOCH, i)).k);
    days.forEach((k, i) => expect(days.slice(Math.max(0, i - 14), i), `day ${i + 1}, ${k}`).not.toContain(k));
    expect(new Set(days).size).toBe(crCases.length);
    // Frozen: a new case must not change a day that students have already seen or shared.
    expect(days.slice(0, 7)).toMatchInlineSnapshot(`
      [
        "cr:CR-13",
        "cr:CR-23",
        "cr:CR-25",
        "cr:CR-28",
        "cr:CR-26",
        "cr:CR-03",
        "cr:CR-01",
      ]
    `);
  });

  it("deals practice unseen first, then the lost ones, and keeps the passage of the day for last among the new", () => {
    const cs = ["rc:a:0", "rc:b:1", "rc:c:0", "rc:d:0"].map((k) => ({ ...c, k }));
    const runs = [run({ k: "rc:a:0", ok: true, d: "2026-12-28" }), run({ k: "rc:d:0", ok: false, d: "2026-12-29" })];
    expect(practiceOrder(cs, runs, "b").map((x) => x.k)).toEqual(["rc:c:0", "rc:b:1", "rc:d:0", "rc:a:0"]);
    expect(practiceOrder(cs, [...runs, run({ k: "rc:d:0", d: "2026-12-30" })]).map((x) => x.k)).toEqual([
      "rc:b:1",
      "rc:c:0",
      "rc:a:0",
      "rc:d:0",
    ]);
    expect(rcRef("rc:tech-opacity:2")).toEqual({ set: "tech-opacity", qi: 2 });
    expect(rcRef("cr:CR-01")).toBeNull();
  });

  it("is kept in the student's state, counts as a day of study, and shows in History", () => {
    const st = normalize({
      ...blankState(),
      holdRuns: [
        run({ id: "h1", k: "cr:CR-01", word: 4, found: true }),
        { id: "", d: "2026-12-28", k: "x" },
        { id: "bad", d: "nope", k: "x" },
      ] as HoldRun[],
    });
    expect(st.holdRuns).toHaveLength(1);
    expect(st.holdRuns[0]).toMatchObject({ id: "h1", word: 4, found: true, mode: "daily" });
    expect([...activityDays(st)]).toEqual(["2026-12-28"]);
    const item = historyDays(st)
      .flatMap((d) => d.items)
      .find((i) => i.id === "hold-h1");
    expect(item).toMatchObject({ icon: "hold", href: "/hold?run=h1" });
    expect(item!.detail).toBe("Held, found the trick, +3");
  });
});
