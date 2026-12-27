import { describe, expect, it } from "vitest";
import { fmtSecs } from "./date";

describe("seconds as m:ss", () => {
  it("rounds before splitting, so no time reads 1:60", () => {
    expect([0, 9, 60, 75, 119.4, 119.6, 59.6, 3600].map(fmtSecs)).toEqual([
      "0:00",
      "0:09",
      "1:00",
      "1:15",
      "1:59",
      "2:00",
      "1:00",
      "60:00",
    ]);
  });
});
