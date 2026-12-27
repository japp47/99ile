/**
 * Important updates. Newest first. Edit this file to post a new update, and move CHECKED to the day you last checked
 * every entry against its official site (the page shows it).
 * status: "official" once the exam body has published it (and we have read it there); "reported" for what has happened
 * or been announced but we know only from news and coaching sites so far (iimcat.ac.in cannot be read by a script);
 * "expected" for estimates from past years' pattern. Always link the official page, or the best source until there is one.
 */

/** The day every entry was last checked against its official site. */
export const CHECKED = "2026-12-26";
import { benchmark } from "./percentiles";

const B99 = benchmark(99);

export interface Update {
  id: string;
  date: string;
  exam: "CAT" | "XAT" | "SNAP" | "NMAT" | "Other";
  status: "official" | "reported" | "expected" | "tip";
  title: string;
  body: string;
  link?: [string, string];
  /** The dates the entry is about, [ISO date, what happens], shown on the page's "Coming up" strip until they pass. */
  dates?: [string, string][];
}

export const UPDATES: Update[] = [
  {
    id: "extension-live",
    date: "2026-11-19",
    exam: "Other",
    status: "tip",
    title: "The 99ile Chrome extension is live",
    body: "Select a passage in any essay or editorial and click “Add to RC set”: 99ile opens beside the article with four CAT-style questions, and in review the line that decides each answer is highlighted on the page. Free, in Chrome, Edge and Brave on a computer.",
    link: ["Add to Chrome", "https://99ile.in/chrome"],
  },
  {
    id: "cat27-start",
    date: "2026-12-02",
    exam: "CAT",
    status: "tip",
    title: "Starting for CAT 2027 this month? The first three months are for basics",
    body: "Most toppers and coaches agree on the order: a daily reading habit and VA basics, Quant from school arithmetic and algebra, and DILR set types one at a time, with full mocks from about June. Answer four questions and 99ile sets your minutes per section and your first step.",
    link: ["Make my plan", "/setup"],
  },
  {
    id: "cat26-pattern",
    date: "2026-12-26",
    exam: "CAT",
    status: "reported",
    title: "What CAT 2026 changed, for CAT 2027",
    body: "Three slots of 68 questions (VARC 24, DILR 22, QA 22, 40 minutes each), the same structure as CAT 2025. The solved papers on coaching sites agree on one change in Verbal Ability: odd sentence out was gone from all three slots, and a cloze took its place, a short passage with four blanks, options for each blank and one typed four-digit answer. The eight VA questions were three cloze, three para jumbles and two summaries. DILR again had five sets a slot, so choosing which to attempt decided the section. A cloze drill is next on our list; odd sentence out stays in the drills, because the mix has changed before.",
    link: ["IMS slot 1 analysis", "https://www.imsindia.com/cat-2026-slot-1-analysis/"],
  },
  {
    id: "cat26-results",
    date: "2026-12-24",
    exam: "CAT",
    status: "reported",
    title: "CAT 2026 results are out; scorecards stay valid until 31 December 2027",
    body: "IIM Indore declared the results on 23 December, ahead of the first week of January that the bulletin gave. As reported, about 2.84 lakh registered, 2.44 lakh sat the exam and 12 scored 100 percentile; three objections to the answer key were accepted out of 91. Taking CAT again in 2027? Start from your own response sheet: the questions you could solve untimed are the marks to win back.",
    link: [
      "Organiser report",
      "https://organiser.org/2026/12/24/434300/bharat/cat-2026-result-declared-12-candidates-scored-100-percentile-iims-to-release-mba-admission-shortlists-next/",
    ],
  },
  {
    id: "cat26-papers",
    date: "2026-12-26",
    exam: "CAT",
    status: "tip",
    title: "CAT 2026 papers are out: keep them for your mocks",
    body: "Coaching sites have posted the papers with solutions. A real paper you have never seen is the closest thing to the exam, and there are only a few: sit one whole, timed, from June 2027, and practise on older papers until then.",
    link: ["Cracku, slot 2 VARC solved", "https://cracku.in/cat-2026-slot-2-varc-question-paper-solved"],
  },
  {
    id: "cat27-date",
    date: "2026-10-17",
    exam: "CAT",
    status: "expected",
    title: "CAT 2027 expected on Sunday 28 November 2027",
    body: "This is Cracku's estimate from the usual last-Sunday-of-November pattern; the IIMs take turns to run it, and Cracku expects IIM Ahmedabad next. The planner counts down to it and will move to the official date once the conducting IIM announces it, usually at the end of July.",
    link: ["iimcat.ac.in", "https://iimcat.ac.in"],
  },
  {
    id: "cat27-reg",
    date: "2026-10-17",
    exam: "CAT",
    status: "expected",
    title: "CAT 2027 registration likely from early August 2027",
    body: "Registration has opened in the first week of August and closed in mid-September in recent years. Keep a scanned photo, signature and category certificates ready, and register early so you get a test city you want.",
  },
  {
    id: "xat27",
    date: "2026-12-26",
    exam: "XAT",
    status: "official",
    title: "XAT 2027 is on Sunday 3 January, 2 pm to 5 pm",
    body: "Registration has closed, and Careers360 reports the admit card is out on XLRI's site: download it with your XAT ID and password, and check the reporting time on it. Its verbal and decision-making sections are excellent hard practice even if you only target CAT, so look for the paper in January.",
    link: ["xatonline.in", "https://xatonline.in"],
    dates: [["2027-01-03", "XAT 2027"]],
  },
  {
    id: "snap26",
    date: "2026-12-26",
    exam: "SNAP",
    status: "official",
    title: "SNAP 2026: all three tests are done; results on 12 January",
    body: "The tests were on 13, 19 and 26 December. Symbiosis counts the best of up to three attempts of 60 minutes, and gives results on 12 January 2027. Speed matters more than depth in SNAP, so if you plan to take it next year, add short timed sets in the weeks after CAT.",
    link: ["snaptest.org", "https://www.snaptest.org/snap-important-dates"],
    dates: [["2027-01-12", "SNAP results"]],
  },
  {
    id: "nmat26",
    date: "2026-12-26",
    exam: "NMAT",
    status: "expected",
    title: "NMAT 2026 is over; the next window is expected late in 2027",
    body: "Coaching sites reported this year's window as 2 November to 20 December, with registration from 20 August. NMAT by GMAC has no negative marking and allows retakes in the same window, so it suits someone who wants a second chance in one season. GMAC's own page has the new dates when they are set.",
    link: ["mba.com/nmat", "https://www.mba.com/exams/nmat"],
  },
  {
    id: "varc-bench",
    date: "2026-10-18",
    exam: "CAT",
    status: "tip",
    title: `VARC benchmark: about ${B99.safe} scaled for 99 percentile in CAT 2025`,
    body: `The 99 percentile took a scaled ${B99.values} in CAT ${B99.years}, averaging the tables ${B99.sources} built from the results. That is roughly 15 to 17 correct with no more than 3 wrong. Progress shows the target for your own percentile, and the estimator turns a score into a percentile.`,
  },
];
