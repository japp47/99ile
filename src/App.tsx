import { Suspense, useEffect, useRef, useState } from "react";
import {
  createBrowserRouter,
  createRoutesFromElements,
  Outlet,
  Route,
  useLocation,
  useRouteError,
} from "react-router-dom";
import { page } from "./lib/pageLoad";
import { isStaleChunk, reloadOnce, staleUrl } from "./lib/reload";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import { canonicalUrl } from "./lib/domain";
import { setDescription, setNoindex } from "./lib/meta";
import { isPersonalPath } from "./lib/seo";
import { titleFor } from "./lib/titles";
import { whenIdle } from "./lib/idle";
import { API_ENABLED } from "./lib/api";

// Each page loads when it is first opened, so the first visit downloads only the shell and the home page.
// The pages in the phone's bottom bar are fetched once the browser is idle, so they open without a wait.
const load = {
  today: () => import("./pages/Today"),
  practice: () => import("./pages/practice/Hub"),
  progress: () => import("./pages/Progress"),
};
const Errors = page(() => import("./pages/Errors"));
const Exams = page(() => import("./pages/Exams"));
const GuideList = page(() => import("./pages/Guides").then((m) => ({ default: m.GuideList })));
const GuidePage = page(() => import("./pages/Guides").then((m) => ({ default: m.GuidePage })));
const Plan = page(() => import("./pages/Plan"));
const PracticeHub = page(load.practice);
const Library = page(() => import("./pages/practice/Library"));
const RcPlayer = page(() => import("./pages/practice/RcPlayer"));
const ArticleNew = page(() => import("./pages/practice/ArticleNew"));
const ArticlePractice = page(() => import("./pages/practice/ArticlePractice"));
const LrPlayer = page(() => import("./pages/practice/LrPlayer"));
const Redo = page(() => import("./pages/practice/Redo"));
const Sectional = page(() => import("./pages/practice/Sectional"));
const SectionalReview = page(() => import("./pages/practice/Sectional").then((m) => ({ default: m.SectionalReview })));
const SpeedTest = page(() => import("./pages/practice/SpeedTest"));
const VaPlayer = page(() => import("./pages/practice/VaPlayer"));
const Hold = page(() => import("./pages/practice/Hold"));
const HoldPractice = page(() => import("./pages/practice/Hold").then((m) => ({ default: m.HoldPractice })));
const CrPlayer = page(() => import("./pages/practice/CrPlayer"));
const ClueDrill = page(() => import("./pages/practice/ClueDrill"));
const MustCould = page(() => import("./pages/practice/MustCould"));
const FirstMove = page(() => import("./pages/practice/FirstMove"));
const Arena = page(() => import("./pages/practice/Arena"));
const Replay = page(() => import("./pages/practice/Replay"));
const ReplayPlayer = page(() => import("./pages/practice/ReplayPlayer"));
const Progress = page(load.progress);
const Roadmap = page(() => import("./pages/Roadmap"));
const Section = page(() => import("./pages/Section"));
const Settings = page(() => import("./pages/Settings"));
const Stories = page(() => import("./pages/Stories"));
const Today = page(load.today);
const Updates = page(() => import("./pages/Updates"));
const Words = page(() => import("./pages/Words"));
const Journal = page(() => import("./pages/Journal"));
const MockReview = page(() => import("./pages/tracker/MockReview"));
const Review = page(() => import("./pages/Review"));
const History = page(() => import("./pages/History"));
const SignIn = page(() => import("./pages/SignIn"));
const You = page(() => import("./pages/You"));
const Admin = page(() => import("./pages/Admin"));
const Privacy = page(() => import("./pages/Privacy"));
const Contact = page(() => import("./pages/Contact"));
const Unsubscribe = page(() => import("./pages/Unsubscribe"));
const Extension = page(() => import("./pages/Extension"));
const Setup = page(() => import("./pages/Setup"));
// The extension's side panel (F53, D110): its own slim frame, loaded only there.
const PanelLayout = page(() => import("./pages/panel/PanelLayout"));
const PanelHome = page(() => import("./pages/panel/PanelHome"));
const PanelArticle = page(() => import("./pages/panel/PanelArticle"));
const PanelWords = page(() => import("./pages/panel/PanelWords"));
// Only in builds with the API on: where a scanned link code lands (B4).
const LinkPage = API_ENABLED ? page(() => import("./pages/Link")) : null;

function Title() {
  const { pathname } = useLocation();
  const arrived = useRef(false);
  useEffect(() => {
    document.title = titleFor(pathname);
    setNoindex(isPersonalPath(pathname));
    // The page a visit opens on came with its own description (scripts/pages.ts). After a move inside the site it goes
    // back to the site's; a page that has its own (a guide, a set) sets it after this runs.
    if (arrived.current) setDescription();
    arrived.current = true;
    // One address per page for search engines, whichever address it was reached by (99ile.in is the only real one).
    let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = canonicalUrl(pathname);
  }, [pathname]);
  return null;
}

/**
 * Fetches the bottom-bar pages in advance, once the page in front of the student has loaded and the browser is idle,
 * so they never compete with it for a slow connection. Skipped with Data Saver on or on 2G.
 */
function usePreload() {
  useEffect(() => {
    const net = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (net?.saveData || /2g/.test(net?.effectiveType ?? "")) return;
    // One that does not arrive is asked for again when the student opens it.
    const ahead = (page: () => Promise<unknown>) => void page().catch(() => undefined);
    return whenIdle(() => {
      ahead(load.today);
      ahead(load.practice);
      ahead(load.progress);
    }, 4000);
  }, []);
}

/**
 * Counts each page opened (D5, `lib/usage.ts`): totals per day, no ids. The module loads on the first page change
 * after idle, so it never joins the first download.
 */
function usePageCount() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!API_ENABLED) return;
    return whenIdle(() => {
      void import("./lib/usage").then((m) => m.countPage(pathname));
    }, 1000);
  }, [pathname]);
}

function App() {
  usePreload();
  usePageCount();
  return (
    <>
      <Title />
      <Outlet />
    </>
  );
}

const TROUBLE = {
  offline: {
    title: "You are offline",
    text: "This page is not on your device yet. Your progress is safe here. Connect, then reload to open it.",
  },
  stale: {
    title: "99ile was just updated",
    text: "This page is from the version before. Reload to open the new one; your progress is safe on this device.",
  },
  broken: {
    title: "Something went wrong",
    text: "This page could not open. Your progress is safe on this device. Reload, or go back to the home page.",
  },
};

/**
 * When a page fails to render. A code file that failed to load means a deploy happened while the tab was open: reload
 * once and the new version opens (lib/reload.ts). Anything else gets a plain page with a way out, never the router's
 * "Unexpected Application Error". Plain markup and inline-light classes: it must work even when other files do not load.
 * `inside` the layout, the menu stays, so one broken page never takes the rest of the site with it.
 */
function RouteError({ inside = false }: { inside?: boolean }) {
  const err = useRouteError();
  const missing = isStaleChunk(err);
  const offline = missing && !navigator.onLine;
  const [reloading, setReloading] = useState(missing && !offline);
  useEffect(() => {
    if (missing && !offline && !reloadOnce(Date.now(), staleUrl(err))) setReloading(false);
  }, [missing, offline, err]);
  if (reloading) return <p className="p-6 text-base text-muted-foreground">Loading the new version of 99ile…</p>;
  const { title, text } = TROUBLE[offline ? "offline" : missing ? "stale" : "broken"];
  const Box = inside ? "div" : "main";
  return (
    <Box
      className={
        inside
          ? "mx-auto flex max-w-xl flex-col gap-4 py-10"
          : "mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-6 py-10"
      }
    >
      <h1 className="text-title font-bold">{title}</h1>
      <p className="text-base text-foreground/85">{text}</p>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => {
            const u = staleUrl(err);
            if (u) void fetch(u, { cache: "reload" }).finally(() => location.reload());
            else location.reload();
          }}
          className="h-11 rounded-md bg-primary px-5 text-base font-semibold text-primary-foreground"
        >
          Reload
        </button>
        <a href="/" className="text-base font-medium text-primary underline underline-offset-4">
          Home
        </a>
      </div>
    </Box>
  );
}

export const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<App />} errorElement={<RouteError />}>
      <Route
        path="panel"
        element={
          <Suspense fallback={null}>
            <PanelLayout />
          </Suspense>
        }
      >
        <Route index element={<PanelHome />} />
        <Route path="article" element={<PanelArticle />} />
        <Route path="article/:id" element={<ArticlePractice />} />
        <Route path="words" element={<PanelWords />} />
      </Route>
      <Route element={<Layout />}>
        <Route errorElement={<RouteError inside />}>
          <Route index element={<Home />} />
          <Route path="today" element={<Today />} />
          <Route path="plan" element={<Plan />} />
          <Route path="practice" element={<PracticeHub />} />
          <Route path=":sec/practice" element={<PracticeHub />} />
          <Route path="practice/library" element={<Library />} />
          <Route path="practice/rc/:id" element={<RcPlayer />} />
          <Route path="practice/article" element={<ArticleNew />} />
          <Route path="practice/article/:id" element={<ArticlePractice />} />
          <Route path="practice/lr/:id" element={<LrPlayer />} />
          <Route path="practice/va" element={<VaPlayer />} />
          <Route path="practice/cr" element={<CrPlayer />} />
          <Route path="practice/clues" element={<ClueDrill />} />
          <Route path="practice/must-could" element={<MustCould />} />
          <Route path="practice/first-move" element={<FirstMove />} />
          <Route path="practice/arena" element={<Arena />} />
          <Route path="practice/replay" element={<Replay />} />
          <Route path="practice/replay/:id" element={<ReplayPlayer />} />
          <Route path="hold" element={<Hold />} />
          <Route path="practice/hold" element={<HoldPractice />} />
          <Route path="practice/speed" element={<SpeedTest />} />
          <Route path="practice/redo" element={<Redo />} />
          <Route path="practice/sectional" element={<Sectional />} />
          <Route path="practice/sectional/:id" element={<SectionalReview />} />
          <Route path="progress" element={<Progress />} />
          <Route path="progress/mock-review" element={<MockReview />} />
          <Route path="progress/mock-review/:id" element={<MockReview />} />
          <Route path="review" element={<Review />} />
          <Route path="review/:monday" element={<Review />} />
          <Route path="history" element={<History />} />
          <Route path="signin" element={<SignIn />} />
          <Route path="you" element={<You />} />
          <Route path="admin" element={<Admin />} />
          <Route path="errors" element={<Errors />} />
          <Route path="words" element={<Words />} />
          <Route path="journal" element={<Journal />} />
          <Route path="updates" element={<Updates />} />
          <Route path="exams" element={<Exams />} />
          <Route path="guides" element={<GuideList />} />
          <Route path="guides/:id" element={<GuidePage />} />
          <Route path="stories" element={<Stories />} />
          <Route path="roadmap" element={<Roadmap />} />
          <Route path="settings" element={<Settings />} />
          <Route path="contact" element={<Contact />} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="unsubscribe" element={<Unsubscribe />} />
          <Route path="extension" element={<Extension />} />
          <Route path="setup" element={<Setup />} />
          {LinkPage && <Route path="link" element={<LinkPage />} />}
          <Route path=":id" element={<Section />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Route>,
  ),
  {
    basename: import.meta.env.BASE_URL,
    future: { v7_relativeSplatPath: true },
  },
);
