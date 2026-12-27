import type { Guide } from "../data/guides";
import { genreIn, isDi, LR_TYPE, type LrMeta, type RcMeta } from "../practice/types";
import { SITE_URL } from "./domain";
import { describe, guideDescription } from "./seo";
import { lrName, pageTitle, rcName, replayName, TITLES } from "./titles";

/**
 * What a link to each page looks like when it is shared, and what a reader that runs no scripts is told (26 Dec 2026).
 * The site is one app behind one index.html, so every link used to show the same title, sentence and picture, whichever
 * set or guide was sent. scripts/pages.ts writes a copy of the built index.html for each page listed here with its own
 * words in the head; Cloudflare Pages serves that file for the address, and index.html for any other. Used only at
 * build time and by tests, never by the app: a page sets its own tab title with lib/titles.ts.
 */

/** The share pictures in public/og, drawn by scripts/og.mjs: [file, what it shows]. */
export const CARDS = {
  home: "Two answer options that both look right, one struck out with its reason, over the line of the passage that decides it.",
  rc: "A passage with one line highlighted: the line that proves the answer.",
  lr: "A results grid for four teams, half filled in, with the newest deduction highlighted.",
  di: "A bar chart of six regions with one bar picked out.",
  replay: "Bars shrinking from 120 possible orders to 1 as the clues are used.",
  arena: "Five sets, A to E, with three picked in order and two left.",
  hold: "A short argument for switching to option D, with the trick in it marked in yellow, over two choices: hold B or switch to D.",
  article: "An article with a selected passage beside four question cards.",
  guide: "A hill of dots showing where a score falls among all CAT takers, the last few in yellow.",
} as const;
export type Card = keyof typeof CARDS;

export interface SharePage {
  path: string;
  /** The page's name, as in the tab. */
  name: string;
  /** The line a shared link shows large. */
  headline: string;
  description: string;
  card: Card;
}

const FREE = "Free, no sign-up.";

export const rcPage = (s: RcMeta): SharePage => ({
  path: `/practice/rc/${s.id}`,
  name: rcName(s.title),
  headline: s.title,
  card: "rc",
  description: describe(
    `A ${s.difficulty} CAT-style RC on ${genreIn(s.genre)}: ${s.words} words, ${s.questions} questions, and a reason for every option. Can you mark the line that proves each answer? ${FREE}`,
    200,
  ),
});
export const lrPage = (s: LrMeta): SharePage => ({
  path: `/practice/lr/${s.id}`,
  name: lrName(s.title, isDi(s.type)),
  headline: s.title,
  card: isDi(s.type) ? "di" : "lr",
  description: describe(
    `A ${s.difficulty} CAT-style ${LR_TYPE[s.type].label.toLowerCase()} set: ${s.questions} questions in ${s.minutes} minutes, every answer checked in code and the solution drawn step by step. ${FREE}`,
    200,
  ),
});
export const replayPage = (p: { id: string; title: string; clues: unknown[] }): SharePage => ({
  path: `/practice/replay/${p.id}`,
  name: replayName(p.title),
  headline: `${p.title}: can you get it down to one?`,
  card: "replay",
  description: `A DILR set with ${p.clues.length} clues. Mark the board after each one and see how many arrangements are still possible. ${FREE}`,
});
export const guidePage = (g: Guide): SharePage => ({
  path: `/guides/${g.id}`,
  name: g.title,
  headline: g.title,
  description: guideDescription(g),
  card: "guide",
});

/** The pages that are one of a kind. A name comes from the tab titles, so the two never differ. */
const only = (path: string, card: Card, headline: string, description: string): SharePage => ({
  path,
  card,
  headline,
  description,
  name: TITLES[path],
});

export const fixedPages = (n: { rc: number; lr: number; di: number }): SharePage[] => [
  only(
    "/today",
    "home",
    "Today's CAT practice, sized to the time you have",
    `One passage, one logic or data set and the questions you missed, fitted to 30 minutes or three hours. ${FREE}`,
  ),
  only(
    "/setup",
    "home",
    "Make your CAT plan in a minute",
    `Four questions about your days, your time and where you stand, and a plan that changes as you answer. ${FREE}`,
  ),
  only(
    "/varc",
    "rc",
    "VARC for CAT: what is asked, and how to practise it",
    `How the section works, a guide to each question type, and original RC and VA practice with a reason for every option. ${FREE}`,
  ),
  only(
    "/dilr",
    "lr",
    "DILR for CAT: every set type, and where to start one",
    `A guide to each logic set type and each kind of chart, past CAT sets in the order to try them, and original sets solved step by step. ${FREE}`,
  ),
  only(
    "/quant",
    "guide",
    "Quant for CAT, topic by topic",
    "What the section asks and what is coming to 99ile. VARC and DILR practice are open now, free.",
  ),
  only(
    "/practice",
    "home",
    "Free CAT practice where every option is explained",
    `${n.rc} original passages and ${n.lr + n.di} logic and data sets. Prove your answer, then see why the others are wrong. ${FREE}`,
  ),
  only(
    "/varc/practice",
    "rc",
    "Free CAT RC and VA practice, every option explained",
    `${n.rc} original passages and a VA drill each day. Mark the line that proves your answer, then see why each other option is wrong. ${FREE}`,
  ),
  only(
    "/dilr/practice",
    "lr",
    `${n.lr + n.di} free LR and DI sets for CAT, solved step by step`,
    `Original sets, each on a timer with CAT's calculator, every answer checked in code. ${FREE}`,
  ),
  only(
    "/practice/library",
    "rc",
    `${n.rc} original CAT RC passages, free`,
    `Pick by genre and level: philosophy, economics, science, history and more, each with a reason for every option. ${FREE}`,
  ),
  only(
    "/practice/arena",
    "arena",
    "Five DILR sets. Which would you leave?",
    `Pick your order, solve against 40 minutes, then see where the time went and which pick cost you marks. ${FREE}`,
  ),
  only(
    "/practice/replay",
    "replay",
    "Solve a DILR set and watch the answers narrow",
    `Mark the board after each clue and see how many arrangements are still possible, down to the last one. ${FREE}`,
  ),
  only(
    "/practice/article",
    "article",
    "Turn the article you are reading into a CAT RC set",
    "Paste an essay or editorial and get four CAT-style questions, each with the line that decides the answer. Free with a Google sign-in.",
  ),
  only(
    "/extension",
    "article",
    "CAT RC practice on any page you are reading",
    "The free 99ile extension for Chrome: select a passage and answer four CAT-style questions beside it, with the deciding lines highlighted.",
  ),
  only(
    "/practice/sectional",
    "rc",
    "A timed VARC section, marked the way CAT marks it",
    `40 minutes and 24 questions on a CAT-style screen, then an answer-by-answer review. ${FREE}`,
  ),
  only(
    "/practice/va",
    "rc",
    "Today's VA drill: eight questions, about 12 minutes",
    `Jumbles, summaries and sentence questions, the same eight for everyone today, each explained. ${FREE}`,
  ),
  only(
    "/practice/cr",
    "home",
    "Critical reasoning: spot what the argument leans on",
    `Short arguments, one question each: assumption, strengthen, weaken, inference, flaw and paradox. ${FREE}`,
  ),
  only(
    "/practice/clues",
    "lr",
    "Can you read a DILR clue exactly?",
    `Eight clues with “only if”, “unless” and “between”. Put each on a small board, and any misreading is named. ${FREE}`,
  ),
  only(
    "/practice/must-could",
    "lr",
    "Must be true, or only could be?",
    `Sort six statements by whether they hold in every arrangement of a set, in some, or in none. ${FREE}`,
  ),
  only(
    "/practice/first-move",
    "lr",
    "Which clue would you start with?",
    `Pick the first move in a DILR set and see how many arrangements each clue leaves open. ${FREE}`,
  ),
  only(
    "/hold",
    "hold",
    "Hold or Switch: would you give up a right answer?",
    `One question a day. Pick an answer, and we argue for a different one. The argument may be sound, or it may hide a trick. Hold, or switch? ${FREE}`,
  ),
  only(
    "/practice/hold",
    "hold",
    "Practise the moment between two options",
    `Pick an answer to a question from a real passage, then read an argument for a different one. Hold, switch, or find the trick in it. ${FREE}`,
  ),
  only(
    "/practice/speed",
    "rc",
    "How fast do you read, and how much stays?",
    `One timed passage, then two questions to check it went in. ${FREE}`,
  ),
  only(
    "/guides",
    "guide",
    "Plain guides to preparing for CAT",
    "The year month by month, working and studying alongside, analysing a mock, and exam day. Free to read.",
  ),
  only(
    "/exams",
    "guide",
    "CAT, XAT, SNAP and NMAT compared",
    "Pattern, marking and what each exam rewards, side by side.",
  ),
  only(
    "/updates",
    "guide",
    "CAT updates, each checked at its source",
    "Dates and changes for CAT and other MBA exams, marked official, reported or expected.",
  ),
  only(
    "/stories",
    "guide",
    "How CAT toppers prepared",
    "What they did, in what order, and what they would change, with links to each account.",
  ),
  only(
    "/roadmap",
    "home",
    "What is coming to 99ile",
    "What is live, what is next and when, on the free CAT practice site.",
  ),
  only(
    "/contact",
    "home",
    "Write to 99ile",
    "Ask a question, report a mistake in a set, or tell us what to build. Every message is read.",
  ),
  only(
    "/privacy",
    "home",
    "What 99ile keeps, and what it does not",
    "Your progress stays on your device unless you turn sync on. No ads and no trackers.",
  ),
];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const cardUrl = (card: Card): string => `${SITE_URL}/og/${card}.png`;

/**
 * index.html with this page's own words. Every swap must find its tag exactly once: if index.html changes shape, the
 * build stops here rather than shipping pages that all say the same thing again.
 */
export function pageHtml(index: string, p: SharePage): string {
  const swaps: [RegExp, string][] = [
    [
      /<title>[^<]*<\/title>/g,
      `<title>${esc(pageTitle(p.name))}</title>\n    <link rel="canonical" href="${esc(SITE_URL + p.path)}" />`,
    ],
    [/<meta name="description" content="[^"]*" \/>/g, `<meta name="description" content="${esc(p.description)}" />`],
    [
      /<meta property="og:title" content="[^"]*" \/>/g,
      `<meta property="og:title" content="${esc(p.headline)}" />\n    <meta property="og:url" content="${esc(SITE_URL + p.path)}" />`,
    ],
    [
      /<meta property="og:description" content="[^"]*" \/>/g,
      `<meta property="og:description" content="${esc(p.description)}" />`,
    ],
    [
      /<meta property="og:image" content="[^"]*" \/>/g,
      `<meta property="og:image" content="${esc(cardUrl(p.card))}" />`,
    ],
    [
      /<meta property="og:image:alt" content="[^"]*" \/>/g,
      `<meta property="og:image:alt" content="${esc(CARDS[p.card])}" />`,
    ],
    // For a reader without scripts: this page's heading and sentence in place of the home page's.
    [/<h1>[^<]*<\/h1>\s*<p>[^<]*<\/p>/g, `<h1>${esc(p.headline)}</h1>\n        <p>${esc(p.description)}</p>`],
  ];
  return swaps.reduce((html, [find, put]) => {
    const n = html.match(find)?.length ?? 0;
    if (n !== 1) throw new Error(`${p.path}: ${find} found ${n} times in index.html, not once`);
    return html.replace(find, () => put);
  }, index);
}
