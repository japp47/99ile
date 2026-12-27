import { cleanup, render, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router"; // not "react-router/dom": Node loads that one twice
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { STORAGE_KEY, type AppState } from "../lib/state";

// As production is built: the API and Google sign-in on. The app is loaded after, since it reads these once.
vi.stubEnv("VITE_API_ENABLED", "1");
vi.stubEnv("VITE_GOOGLE_SIGNIN", "1");
const [{ routes }, { FocusProvider }, { StoreProvider }] = await Promise.all([
  import("../App"),
  import("../lib/focus"),
  import("../lib/store"),
]);

/** One address for every page there is, with a wrong one for each page that takes an id. */
export const PAGES =
  `/ /today /plan /practice /varc/practice /dilr/practice /quant/practice /practice/library /practice/rc/arts-perspective
  /practice/rc/none /practice/article /practice/article/none /practice/lr/none /practice/va /practice/cr /practice/clues
  /practice/must-could /practice/first-move /practice/arena /practice/replay /practice/replay/none /hold /practice/hold
  /practice/speed /practice/redo /practice/sectional /practice/sectional/none /progress /progress/mock-review
  /progress/mock-review/none /review /review/not-a-date /history /signin /you /admin /errors /words /journal /updates
  /exams /guides /guides/none /stories /roadmap /settings /contact /privacy /unsubscribe /extension /setup /link /varc
  /dilr /quant /nope /nope/deeper /panel /panel/article /panel/words`.split(/\s+/);

/** A browser's storage in memory: newer versions of Node keep the name `localStorage` for themselves. */
function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
  };
}

const complaints: string[] = [];
beforeEach(() => {
  complaints.length = 0;
  vi.stubGlobal("localStorage", memoryStorage());
  vi.stubGlobal("sessionStorage", memoryStorage());
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")));
  const complain = (...a: unknown[]) => void complaints.push(a.map(String).join(" ").slice(0, 400));
  vi.spyOn(console, "error").mockImplementation(complain);
  vi.spyOn(console, "warn").mockImplementation(complain);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function open(path: string, save?: AppState) {
  if (save) localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  const { container } = render(
    <StoreProvider>
      <FocusProvider>
        <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
      </FocusProvider>
    </StoreProvider>,
  );
  await waitFor(() => expect(container.querySelector("main h1, main h2")).not.toBeNull(), { timeout: 8000 });
  await new Promise((r) => setTimeout(r, 30)); // effects that run just after
  expect(container.textContent).not.toMatch(/Something went wrong|could not load/);
  expect(complaints).toEqual([]);
}

/**
 * Opens each page with no internet, and fails when one breaks, stays empty, or makes React complain. The other tests
 * check the logic; this checks that the pages stand up. For a file that runs in happy-dom.
 */
export function opens(paths: string[], save?: AppState) {
  it.each(paths)("%s", (path) => open(path, save), 12_000);
}
