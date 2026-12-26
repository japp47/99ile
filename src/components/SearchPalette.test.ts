import { describe, expect, it } from "vitest";
import { TITLES } from "../lib/titles";
import { PAGES, rankSearch } from "./SearchPalette";
import { MAIN, MORE, TRACK } from "./Sidebar";

describe("the pages search can find", () => {
  const found = new Set(PAGES.map((p) => p.href));

  it("include every page in the menu, so one that waits under More is never lost", () => {
    for (const i of [...MAIN, ...TRACK, ...MORE]) expect(found, i.to).toContain(i.to);
  });
  it("include every practice tool", () => {
    // Quant's practice page has nothing in it yet.
    for (const p of Object.keys(TITLES).filter((t) => t.startsWith("/practice/"))) expect(found, p).toContain(p);
  });
});

describe("site search words", () => {
  it("finds a word by its simple form", () => {
    const sync = ["Sync between devices", "sync link code qr scan devices"] as const;
    expect(rankSearch("syncing", ...sync)).toBeGreaterThan(0);
    expect(rankSearch("synced", ...sync)).toBeGreaterThan(0);
    expect(rankSearch("linking devices", ...sync)).toBeGreaterThan(0);
    expect(rankSearch("sync", ...sync)).toBe(3);
  });

  it("does not stretch short words or unrelated ones", () => {
    expect(rankSearch("bus", "Sync between devices", "sync")).toBe(0);
    expect(rankSearch("mocking", "Sync between devices", "sync")).toBe(0);
  });
});
