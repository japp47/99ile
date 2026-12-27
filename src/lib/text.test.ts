import { describe, expect, it } from "vitest";
import { andList } from "./text";

describe("andList", () => {
  it("says a list as a person would", () => {
    expect(andList([])).toBe("");
    expect(andList(["Mon"])).toBe("Mon");
    expect(andList([1, 2])).toBe("1 and 2");
    expect(andList(["Mon", "Wed", "Fri"])).toBe("Mon, Wed and Fri");
  });
});
