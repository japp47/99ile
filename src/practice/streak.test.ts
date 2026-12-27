import { describe, expect, it } from "vitest";
import { MORE, TRACK, trackFor } from "../components/Sidebar";
import { blankState, type AppState } from "../lib/state";
import { hasSomething, isNewcomer } from "./streak";

const day = (d: string) => ({ done: { a: 10 } }) as unknown as AppState["days"][string] & typeof d;
const withDays = (n: number): AppState => {
  const st = blankState();
  for (let i = 1; i <= n; i++) st.days[`2027-01-0${i}`] = day(`2027-01-0${i}`);
  return st;
};

describe("a student's first days", () => {
  it("last until the third active day", () => {
    expect([0, 1, 2, 3].map((n) => isNewcomer(withDays(n)))).toEqual([true, true, true, false]);
  });
  it("show no tracking page while it is empty, and lose none: the rest wait under More", () => {
    const st = blankState(),
      { track, waiting } = trackFor(st);
    expect(track).toEqual([]);
    expect(waiting).toEqual(TRACK);
    expect(new Set([...waiting, ...MORE].map((i) => i.to)).size).toBe(TRACK.length + MORE.length);
  });
  it("bring each page in when it has something of the student's", () => {
    const st = withDays(1);
    st.redo.push({ k: "rc:x:1", last: "2027-01-01", due: "2027-01-02" } as AppState["redo"][number]);
    st.vocab.push({ w: "wager" } as AppState["vocab"][number]);
    expect(trackFor(st).track.map((i) => i.to)).toEqual(["/practice/redo", "/history", "/words"]);
    expect(trackFor(withDays(3)).track.map((i) => i.to)).toEqual(["/history", "/review"]);
  });
  it("only ever hold back tracking pages", () => {
    for (const i of MORE) expect(hasSomething(blankState(), i.to), i.to).toBe(true);
    for (const i of TRACK) expect(hasSomething(blankState(), i.to), i.to).toBe(false);
  });
});
