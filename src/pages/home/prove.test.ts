import { describe, expect, it } from "vitest";
import type { RcSet } from "../../practice/types";
import { PROVE } from "./prove";

const files = import.meta.glob("../../../content/rc/*.json", { eager: true, import: "default" }) as Record<
  string,
  RcSet[]
>;

describe("the question on the home page", () => {
  const set = Object.values(files)
    .flat()
    .find((s) => s.id === PROVE.set)!;
  const q = set.questions.find((x) => x.stem === PROVE.stem)!;

  it("is the site's own, word for word", () => {
    expect(set.title).toBe(PROVE.title);
    expect(set.paras.some((p) => p.includes(`${PROVE.before} ${PROVE.line}`))).toBe(true);
    expect(q).toBeDefined();
  });
  it("shows the right option, a wrong one with its real trap and reason, and the line that settles it", () => {
    const right = PROVE.options.filter((o) => !o.trap),
      wrong = PROVE.options.filter((o) => o.trap);
    expect(right.map((o) => o.t)).toEqual([q.options[q.answer].t]);
    for (const w of wrong) expect(q.options.find((o) => o.t === w.t)).toMatchObject({ trap: w.trap, why: w.why });
    expect(q.lines).toContain(PROVE.line);
  });
});
