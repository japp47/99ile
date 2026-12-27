import { describe, expect, it } from "vitest";
import crCases from "../../content/hold/cr.json";
import rcCases from "../../content/hold/rc.json";
import { CR_ITEMS } from "./cr";
import {
  caseWords,
  cheatRange,
  crQuestion,
  holdVersion,
  rcQuestion,
  rcRef,
  type HoldCase,
  type HoldQuestion,
} from "./hold";
import { RC_SETS } from "./rc";

/** The rules in docs/content/hold-cases.md that a machine can hold us to. What a case claims is read by a person. */
const ALL: HoldCase[] = [...crCases, ...rcCases];
const question = (k: string): HoldQuestion | null => {
  const r = rcRef(k);
  if (r) {
    const s = RC_SETS.find((x) => x.id === r.set);
    return s?.questions[r.qi] ? rcQuestion(s, r.qi) : null;
  }
  const c = CR_ITEMS.find((x) => "cr:" + x.id === k);
  return c ? crQuestion(c) : null;
};
const count = (t: string) => caseWords(t).length;
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const bad = (test: (c: HoldCase) => boolean) => ALL.filter((c) => !test(c)).map((c) => c.k);

describe("Hold or Switch cases", () => {
  it("has a month of daily questions and as many for practice, none twice", () => {
    expect(crCases.length).toBeGreaterThanOrEqual(30);
    expect(rcCases.length).toBeGreaterThanOrEqual(30);
    expect(new Set(ALL.map((c) => c.k)).size).toBe(ALL.length);
    expect(crCases.every((c) => c.k.startsWith("cr:")) && rcCases.every((c) => !!rcRef(c.k))).toBe(true);
  });

  it("every case is for a question we have, unchanged since the case was written", () => {
    // A question was edited: reread both of its cases against it, then paste the new fingerprint into the file.
    const stale = ALL.flatMap((c) => {
      const q = question(c.k),
        v = q ? holdVersion(q) : "no such question";
      return v === c.v ? [] : [`${c.k}: ${v}`];
    });
    expect(stale).toEqual([]);
  });

  it("the trap is a wrong option, and there are four", () => {
    expect(
      bad((c) => {
        const q = question(c.k)!;
        return q.options.length === 4 && c.trap !== q.answer && !!q.options[c.trap];
      }),
    ).toEqual([]);
  });

  it("the cheat is one short piece of the trap case, explained in a sentence or three", () => {
    expect(
      bad(
        (c) =>
          c.lure.t.split(c.lure.cheat).length === 2 && !!cheatRange(c.lure.t, c.lure.cheat) && count(c.lure.cheat) <= 9,
      ),
    ).toEqual([]);
    expect(bad((c) => count(c.lure.why) >= 6 && count(c.lure.why) <= 32)).toEqual([]);
  });

  it("the two cases of a pair are the same length, so length gives nothing away", () => {
    expect(
      bad(
        (c) =>
          [c.lure.t, c.fair].every((t) => count(t) >= 32 && count(t) <= 48) &&
          Math.abs(count(c.lure.t) - count(c.fair)) <= 10,
      ),
    ).toEqual([]);
    expect(Math.abs(mean(ALL.map((c) => count(c.lure.t))) - mean(ALL.map((c) => count(c.fair))))).toBeLessThan(2);
  });

  it("argues in the same plain voice: no letters, no 'you should', nothing 'clear' or 'obvious', nothing about the result", () => {
    const said =
      /\b(clearly|obviously|undoubtedly)\b|you should|\boption [A-D]\b|\b(right|correct|wrong) (answer|option)\b/i;
    expect(ALL.flatMap((c) => [c.lure.t, c.fair].filter((t) => said.test(t)).map(() => c.k))).toEqual([]);
    expect(
      bad((c) => [c.lure.t, c.fair, c.lure.why, c.ctx ?? ""].every((t) => t === t.trim() && !/ {2}|[“”‘’–—]/.test(t))),
    ).toEqual([]);
  });

  it("cannot be told apart by wording alone", () => {
    // A small word counter guesses each case after reading every other pair: chance is 50%. When this fails, look for a habit
    // that one kind has and the other lacks (fair cases once opened with "Look at…" and said "if" three times as often: 61%).
    const words = (t: string) => {
      const w = t.toLowerCase().match(/[a-z']+/g)!;
      return new Set([...w, ...w.slice(1).map((x, i) => w[i] + " " + x)]);
    };
    const pairs = ALL.map((c) => [words(c.lure.t), words(c.fair)]);
    const seen = [0, 1].map((s) => {
      const m = new Map<string, number>();
      pairs.forEach((p) => p[s].forEach((w) => m.set(w, (m.get(w) ?? 0) + 1)));
      return m;
    });
    let right = 0;
    pairs.forEach((p) =>
      p.forEach((ws, s) => {
        let lean = 0;
        ws.forEach((w) => {
          const n = [0, 1].map((k) => (seen[k].get(w) ?? 0) - (p[k].has(w) ? 1 : 0));
          lean += Math.log((n[0] + 0.5) / (n[1] + 0.5));
        });
        if (lean > 0 === (s === 0)) right++;
      }),
    );
    expect(right / (2 * pairs.length)).toBeLessThan(0.6);
  });

  it("a paragraph out of its passage is one paragraph, and its context is one or two sentences", () => {
    expect(
      rcCases
        .filter((c) => {
          const r = rcRef(c.k)!;
          return RC_SETS.find((s) => s.id === r.set)!.questions[r.qi].proof.length !== 1;
        })
        .map((c) => c.k),
    ).toEqual([]);
    expect(bad((c) => c.ctx === undefined || (count(c.ctx) >= 5 && count(c.ctx) <= 30))).toEqual([]);
  });
});
