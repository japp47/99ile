import { describe, expect, it } from "vitest";
import app from "../App.tsx?raw";
import { TITLES, SITE_TITLE, titleFor } from "./titles";

describe("page titles", () => {
  it("name every page the router has, so no tab says only the site's name", () => {
    const routes = [...app.matchAll(/<Route path="([^"]+)"/g)]
      .map((m) => m[1])
      .filter((p) => p !== "*" && p !== ":id" && p !== "words" && p !== "article" && p !== "article/:id");
    expect(routes.length).toBeGreaterThan(40);
    for (const r of routes) {
      const path = "/" + (r === ":sec/practice" ? "varc/practice" : r.replace(/:\w+/, "some-id"));
      expect(titleFor(path), path).not.toBe(SITE_TITLE);
    }
    for (const p of ["/words", "/panel/article", "/panel/words", "/panel/article/x"])
      expect(titleFor(p), p).not.toBe(SITE_TITLE);
  });
  it("are told apart: no two pages share a name", () => {
    const names = Object.values(TITLES);
    expect(new Set(names).size).toBe(names.length);
  });
  it("fall back to the site's name on the home page and for an address that is not a page", () => {
    expect(titleFor("/")).toBe(SITE_TITLE);
    expect(titleFor("/nope")).toBe(SITE_TITLE);
  });
});
