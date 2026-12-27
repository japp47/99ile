import { describe, expect, it } from "vitest";
import { blankState } from "../lib/state";
import { RC_CATALOG } from "../practice/catalog.gen";
import { rcOfDay } from "../practice/daily";
import { DI_ORDER, LR_ORDER, nextLrSet } from "../practice/lrorder";
import { isDi } from "../practice/types";
import { DI_LADDER } from "../sections/dilr/ladder";
import { goFor } from "./go";

const today = "2026-11-04";

describe("a plan block's on-site action (D56)", () => {
  it("opens the next untried LR set, in the practice order", () => {
    const st = blankState();
    expect(goFor({ go: "lr-next", links: [] }, st, today)?.to).toBe(`/practice/lr/${LR_ORDER[0].id}`);
    st.lrAttempts.push({ id: "a", d: today, set: LR_ORDER[0].id, ans: [], c: 0, w: 0, secs: 1, updatedAt: 1 });
    expect(nextLrSet(st.lrAttempts)?.id).toBe(LR_ORDER[1].id);
    expect(goFor({ go: "lr-next", links: [] }, st, today)?.to).toBe(`/practice/lr/${LR_ORDER[1].id}`);
  });
  it("keeps the LR block to logical reasoning sets (D82)", () => {
    const st = blankState();
    LR_ORDER.filter((s) => !isDi(s.type)).forEach((s, i) =>
      st.lrAttempts.push({ id: String(i), d: today, set: s.id, ans: [], c: 0, w: 0, secs: 1, updatedAt: 1 }),
    );
    expect(nextLrSet(st.lrAttempts)).toBeUndefined();
  });
  it("opens the next DI set, charts and tables by turns, then the past CAT ladder, then the redo queue (D82)", () => {
    const st = blankState();
    expect(DI_ORDER.slice(0, 2).map((s) => s.type)).toEqual(["di-chart", "di-table"]);
    expect(goFor({ go: "di-next", links: [] }, st, today)?.to).toBe(`/practice/lr/${DI_ORDER[0].id}`);
    DI_ORDER.forEach((s, i) =>
      st.lrAttempts.push({ id: "d" + i, d: today, set: s.id, ans: [], c: 0, w: 0, secs: 1, updatedAt: 1 }),
    );
    expect(goFor({ go: "di-next", links: [] }, st, today)).toEqual({
      to: DI_LADDER[0][2],
      label: "Open CAT 2021, slot 1: Sales across product subcategories",
    });
    st.ticks[DI_LADDER[0][0]] = 1;
    expect(goFor({ go: "di-next", links: [] }, st, today)?.to).toBe(DI_LADDER[1][2]);
    DI_LADDER.forEach(([id]) => (st.ticks[id] = 1));
    expect(goFor({ go: "di-next", links: [] }, st, today)?.to).toBe("/practice/redo");
  });
  it("sends an RC block to the RC of the day, and to its review once done today", () => {
    const st = blankState(),
      rc = rcOfDay(today);
    expect(goFor({ ptype: "RC", links: [] }, st, today)).toEqual({
      to: `/practice/rc/${rc.id}`,
      label: "Start the RC of the day",
    });
    st.rcAttempts.push({ id: "r1", d: today, set: rc.id, mode: "daily", ans: [], c: 0, w: 0, secs: 1, first: 0 });
    expect(goFor({ ptype: "RC", links: [] }, st, today)?.to).toBe(`/practice/rc/${rc.id}?review=r1`);
  });
  it("opens a second passage for a two-RC block, and a new one when the day's RC is already known", () => {
    const st = blankState(),
      rc = rcOfDay(today),
      two = { name: "Two RCs, 8 minutes each", ptype: "RC", links: [] };
    const took = (id: string, set: string, d: string, c = 2) =>
      st.rcAttempts.push({ id, d, set, mode: "library", ans: [0, 0, 0, 0], c, w: 0, secs: 1, first: 0 });
    took("r1", rc.id, today);
    const second = goFor(two, st, today)!;
    expect(second.label).toMatch(/^Start /);
    expect(second.to).not.toContain(rc.id);
    took("r2", second.to.split("/").pop()!, today);
    expect(goFor(two, st, today)?.to).toContain("?review=");
    // Another day whose RC was taken in an earlier round: a passage not tried yet, the same one all day.
    const old = blankState();
    old.rcAttempts.push({
      id: "o",
      d: "2026-10-20",
      set: rc.id,
      mode: "daily",
      ans: [0],
      c: 1,
      w: 0,
      secs: 1,
      first: 0,
    });
    const next = goFor({ ptype: "RC", links: [] }, old, today)!;
    expect(next.label).toMatch(/^Start /);
    expect(next.to).not.toContain(rc.id);
    expect(goFor({ ptype: "RC", links: [] }, old, today)).toEqual(next);
  });
  it("names the set to take again once the library is done: the weakest, and not one from the last three weeks", () => {
    const st = blankState();
    RC_CATALOG.forEach((s, i) =>
      st.rcAttempts.push({
        id: "r" + i,
        d: i === 3 ? "2026-11-01" : "2026-09-0" + (1 + (i % 9)),
        set: s.id,
        mode: "library",
        ans: [0, 0, 0, 0],
        c: i === 3 ? 0 : i === 7 ? 1 : 3,
        w: 0,
        secs: 1,
        first: 0,
      }),
    );
    expect(goFor({ ptype: "RC", links: [] }, st, today)).toEqual({
      to: `/practice/rc/${RC_CATALOG[7].id}`,
      label: `Retake ${RC_CATALOG[7].title}, last time 1 of 4`,
    });
    LR_ORDER.filter((s) => !isDi(s.type)).forEach((s, i) =>
      st.lrAttempts.push({
        id: "l" + i,
        d: "2026-10-01",
        set: s.id,
        ans: [0, 0],
        c: i === 5 ? 0 : 1,
        w: 0,
        secs: 1,
        updatedAt: 1,
      }),
    );
    expect(goFor({ go: "lr-next", links: [] }, st, today)?.to).toBe(
      `/practice/lr/${LR_ORDER.filter((s) => !isDi(s.type))[5].id}`,
    );
  });
  it("does not take a set from the student's own article for the day's RC", () => {
    const st = blankState();
    st.rcAttempts.push({ id: "a1", d: today, set: "art-1", mode: "library", ans: [0], c: 1, w: 0, secs: 1, first: 0 });
    expect(goFor({ ptype: "RC", links: [] }, st, today)?.label).toBe("Start the RC of the day");
  });
  it("sends VA blocks to the daily drill, named drills to their page, and others to their first link inside the site", () => {
    const st = blankState();
    expect(goFor({ ptype: "Para jumble", links: [] }, st, today)?.to).toBe("/practice/va");
    expect(goFor({ go: "/practice/clues", links: [] }, st, today)).toEqual({
      to: "/practice/clues",
      label: "Start the clue translator",
    });
    expect(
      goFor(
        {
          links: [
            ["Article", "https://example.com"],
            ["Your flashcards", "/words"],
          ],
        },
        st,
        today,
      ),
    ).toEqual({ to: "/words", label: "Your flashcards" });
    expect(goFor({ links: [["Article", "https://example.com"]] }, st, today)).toBeNull();
  });
});
