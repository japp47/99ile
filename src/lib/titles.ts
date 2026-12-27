/**
 * What each page is called: the browser tab, and the title of the page's own HTML file (scripts/pages.ts). Kept small,
 * because the router needs it in the first download; what a page says when it is shared is in lib/pages.ts.
 * titles.test.ts checks that every route in App.tsx has a name here.
 */
export const SITE_TITLE = "99ile: free CAT prep";

export const TITLES: Record<string, string> = {
  "/today": "Today",
  "/plan": "Plan and time",
  "/practice": "Practice",
  "/varc/practice": "VARC practice",
  "/dilr/practice": "DILR practice",
  "/quant/practice": "Quant practice",
  "/practice/library": "RC library",
  "/practice/sectional": "VARC sectional",
  "/practice/va": "VA drill",
  "/practice/cr": "Critical reasoning drill",
  "/practice/speed": "Reading speed test",
  "/hold": "Hold or Switch",
  "/practice/hold": "Hold or Switch practice",
  "/practice/redo": "Redo queue",
  "/practice/arena": "Set Selection Arena",
  "/practice/replay": "DILR replay",
  "/practice/article": "Article to RC",
  "/practice/clues": "Clue translator",
  "/practice/must-could": "Must, could, cannot",
  "/practice/first-move": "First move",
  "/varc": "VARC",
  "/dilr": "DILR",
  "/quant": "Quant",
  "/progress": "Progress",
  "/progress/mock-review": "Analyse a mock",
  "/review": "Weekly review",
  "/history": "History",
  "/errors": "Error log",
  "/words": "Words",
  "/journal": "Reading journal",
  "/updates": "Important updates",
  "/exams": "CAT and other exams",
  "/guides": "Guides",
  "/stories": "Topper stories",
  "/roadmap": "What's coming",
  "/settings": "Settings",
  "/you": "You",
  "/signin": "Sign in",
  "/admin": "Admin",
  "/link": "Link this device",
  "/unsubscribe": "Email settings",
  "/privacy": "Privacy",
  "/contact": "Contact us",
  "/extension": "The 99ile extension",
  "/setup": "Make your plan",
  "/panel": "99ile",
  "/panel/article": "Make an RC set",
  "/panel/words": "Save a word",
};

/** Pages about one thing, until the page itself knows its name (a set, a guide) and sets it with `pageTitle`. */
const UNDER: [string, string][] = [
  ["/guides/", "Guide"],
  ["/panel/article/", "RC practice"],
  ["/practice/rc/", "RC practice"],
  ["/practice/article/", "RC practice"],
  ["/practice/lr/", "DILR practice"],
  ["/practice/replay/", "DILR replay"],
  ["/practice/sectional/", "Sectional review"],
  ["/progress/mock-review/", "Mock review"],
  ["/review/", "Weekly review"],
];

/** The tab title for an address. */
export function titleFor(pathname: string): string {
  const t = TITLES[pathname] ?? UNDER.find(([p]) => pathname.startsWith(p))?.[1];
  return t ? pageTitle(t) : SITE_TITLE;
}
export const pageTitle = (name: string): string => name + " · 99ile";

/** A set's own name in the tab, in history and in search: "Moral luck, CAT RC set", "Can a lobster suffer? CAT RC set". */
const named = (title: string, what: string) => (/[?!.]$/.test(title) ? `${title} ${what}` : `${title}, ${what}`);
export const rcName = (title: string): string => named(title, "CAT RC set");
export const lrName = (title: string, di: boolean): string => named(title, `CAT ${di ? "DI" : "LR"} set`);
export const replayName = (title: string): string => named(title, "DILR replay");
