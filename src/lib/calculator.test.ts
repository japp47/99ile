import { describe, expect, it } from "vitest";
import { run } from "./calculator";

const show = (keys: string) => run(keys.split(" ")).show;

describe("CAT's on-screen calculator", () => {
  it("applies each operation when the next one is pressed, as a simple calculator does", () => {
    expect(show("2 + 3 × 4 =")).toBe("20");
    expect(run("1 2 × 5 = − 1 0 =".split(" ")).log).toEqual(["12 × 5 = 60", "60 − 10 = 50"]);
  });
  it("hides the rounding of decimals", () => {
    expect(show("0 . 1 + 0 . 2 =")).toBe("0.3");
  });
  it("takes a percentage of the first number after + and −, and a hundredth otherwise", () => {
    expect(show("2 0 0 + 1 0 % =")).toBe("220");
    expect(show("2 0 0 × 1 0 % =")).toBe("20");
  });
  it("says what went wrong, and a digit starts again", () => {
    expect(show("8 ÷ 0 =")).toBe("Cannot divide by zero");
    expect(show("0 1/x")).toBe("Cannot divide by zero");
    expect(show("4 ± √")).toBe("Invalid input");
    expect(show("8 ÷ 0 = + 5")).toBe("5");
  });
  it("keeps its memory through C, and clears one entry with CE", () => {
    expect(show("7 M+ C 2 M− MR")).toBe("5");
    expect(show("9 + 4 CE 1 =")).toBe("10");
    expect(show("1 2 3 ⌫")).toBe("12");
  });
});
