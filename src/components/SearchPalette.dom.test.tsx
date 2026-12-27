// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { StoreProvider } from "../lib/store";
import * as resources from "../sections/useResources";
import SearchPalette from "./SearchPalette";

const search = (open = true) => (
  <StoreProvider>
    <SearchPalette open={open} onOpenChange={() => {}} onNavigate={() => {}} />
  </StoreProvider>
);
const type = (q: string) => fireEvent.change(screen.getByRole("combobox"), { target: { value: q } });

beforeEach(() => {
  const m = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("says there are no results once the books are in, also when closed and opened while they load", async () => {
  const { rerender } = render(search());
  type("zzzzqq");
  expect(screen.getByText("Searching your resources…")).toBeTruthy();
  rerender(search(false));
  rerender(search());
  type("zzzzqq");
  expect(await screen.findByText(/No results for/)).toBeTruthy();
  expect(screen.queryByText(/Searching|Loading/)).toBeNull();
});

it("says when the books did not load, and loads them on Try again", async () => {
  const load = vi.spyOn(resources, "loadResources").mockRejectedValue(new TypeError("Failed to fetch"));
  render(search());
  type("zzzzqq");
  const again = await screen.findByRole("button", { name: "Try again" });
  load.mockRestore();
  fireEvent.click(again);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(await screen.findByText(/No results for/)).toBeTruthy();
});
