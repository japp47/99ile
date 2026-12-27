import { beforeEach, describe, expect, it, vi } from "vitest";
import { readPref } from "./prefs";
import { readJson, writeJson } from "./storage";

let store: Map<string, string>;
beforeEach(() => {
  store = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
});

describe("JSON in the browser's storage", () => {
  it("keeps a value and gives it back, and removes it for null", () => {
    writeJson("k", { a: 1 });
    expect(readJson("k")).toEqual({ a: 1 });
    writeJson("k", null);
    expect(store.has("k")).toBe(false);
    expect(readJson("k")).toBeNull();
  });
  it("gives null for damaged text and never throws when storage is blocked", () => {
    store.set("k", "{half");
    expect(readJson("k")).toBeNull();
    const blocked = () => {
      throw new Error("blocked");
    };
    vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked, removeItem: blocked });
    expect(readJson("k")).toBeNull();
    expect(() => writeJson("k", 1)).not.toThrow();
  });
});

describe("a preference", () => {
  const read = <T>(kept: unknown, initial: T) => {
    store.set("p", JSON.stringify(kept));
    return readPref("p", initial);
  };
  it("is read back when it has the shape it should", () => {
    expect(readPref("p", "auto")).toBe("auto");
    expect(read("dark", "auto")).toBe("dark");
    expect(read([1], [] as number[])).toEqual([1]);
  });
  it("falls back when an older version or damage left another shape", () => {
    expect(read(5, "auto")).toBe("auto");
    expect(read(null, { a: 1 })).toEqual({ a: 1 });
    expect(read({ 0: "x" }, [] as string[])).toEqual([]);
    expect(read("x", { a: 1 })).toEqual({ a: 1 });
    store.set("p", "{half");
    expect(readPref("p", 3)).toBe(3);
  });
  it("fills in what an older version did not save", () => {
    expect(read({ a: 2 }, { a: 1, b: 1 })).toEqual({ a: 2, b: 1 });
  });
});
