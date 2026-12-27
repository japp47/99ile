import { lazy, StrictMode, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { router } from "./App";
import { FocusProvider } from "./lib/focus";
import { registerServiceWorker, repairViewport } from "./lib/pwa";
import { StoreProvider } from "./lib/store";
import { API_ENABLED } from "./lib/api";
import { movedTo } from "./lib/domain";
import { whenIdle } from "./lib/idle";
import { takeReminderVisit } from "./lib/notify";
import { fetchPages } from "./lib/pageLoad";
import { Quiet } from "./components/Optional";
import "./index.css";

// Vite's own answer to a code file that did not load, a reload on "vite:preloadError", is left out on purpose: it also
// fired for pages fetched in advance, and wiped what the student was typing. The page that needs the file reloads
// itself instead (RouteError in App.tsx).

// The old address (99ile.pages.dev) only sends students to 99ile.in. Nothing boots there: no service worker, no store.
const moved = movedTo(location);
if (moved) location.replace(moved);
else {
  repairViewport();
  registerServiceWorker();
  if (API_ENABLED) takeReminderVisit();
}

// Sync runs only in builds with the API on, and loads once the browser is idle, never with the first page.
const SyncRunner = API_ENABLED ? lazy(() => import("./components/SyncRunner")) : null;
function Sync() {
  const [ready, setReady] = useState(false);
  useEffect(() => whenIdle(() => setReady(true)), []);
  return SyncRunner && ready ? (
    <Quiet>
      <Suspense fallback={null}>
        <SyncRunner />
      </Suspense>
    </Quiet>
  ) : null;
}

/** The last resort, for an error outside the pages: the router draws its own for everything inside them. */
const Broken = (
  <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-6 py-10">
    <h1 className="text-title font-bold">Something went wrong</h1>
    <p className="text-base">99ile could not start. Your progress is safe on this device.</p>
    <p>
      <a href="/" className="text-base font-medium text-primary underline underline-offset-4">
        Open 99ile again
      </a>
    </p>
  </main>
);

if (!moved) {
  fetchPages(router.state.matches.map((m) => m.route.element));
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <Quiet instead={Broken}>
        <StoreProvider>
          {API_ENABLED && <Sync />}
          <FocusProvider>
            <RouterProvider router={router} />
          </FocusProvider>
        </StoreProvider>
      </Quiet>
    </StrictMode>,
  );
}
