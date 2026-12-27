import { API_ENABLED, SIGNIN_ENABLED } from "../lib/api";

export interface RoadItem {
  title: string;
  text: string;
}
export interface RoadGroup {
  title: string;
  status: string;
  items: RoadItem[];
}

/**
 * Mirrors the order and dates in docs/plan.md. When a feature ships, move its item up a group and move UPDATED to that
 * day (the page shows it); docs/implement.md's done list asks for this on every feature branch.
 */
export const UPDATED = "2026-12-27";

export const ROADMAP: RoadGroup[] = [
  {
    title: "New since November",
    status: "Live",
    items: [
      {
        title: "Article to RC, and a Chrome extension",
        text: "Turn an essay or editorial you are reading into a CAT-style RC set: paste it, upload it, or select it in Chrome and answer beside the article, with the line that decides each answer highlighted on the page. Free with a Google sign-in.",
      },
      {
        title: "Hold or Switch",
        text: "A daily game for the last two options. Pick an answer, and we argue for a different one. Hold, or switch? Some arguments are sound; the others hide one trick, and you tap the word where. Over time it shows how often you keep a right answer and let go of a wrong one. Practise it on real passages too.",
      },
      {
        title: "Prove it from the passage",
        text: "In any RC, mark the line that settles your answer. The review tells you whether that line proves it, which is how you stop falling for the option that only sounds right.",
      },
      {
        title: "A plan that fits you",
        text: "Four questions, one minute: how your days look, your time, where you stand and what feels hardest. They set each section's minutes and your first step, which is now a short passage rather than an article to read.",
      },
      {
        title: "Feedback on your summaries",
        text: "Write a one-line summary of a passage, get a second opinion on what it missed or got wrong, revise it once, and see the smallest change that would fix your own words.",
      },
      {
        title: "Practice that lasts longer",
        text: "The plan now deals one passage and one logic or data set a day, spaces out repeats, and names the set to retake or the past CAT set to try when you have finished ours.",
      },
      {
        title: "Six harder DI sets",
        text: "Totals left blank, line charts that go below zero and pies, on real data and at CAT level. Every answer is checked in code.",
      },
      {
        title: "Replay clips",
        text: "Make a short video of a DILR set being solved, clue by clue, and send it to a friend with a link to try the same set.",
      },
      {
        title: "An Error log that fills itself",
        text: "Wrong answers are logged for you, and the page opens with what to try again first.",
      },
    ],
  },
  {
    title: "Live",
    status: "Live",
    items: [
      {
        title: "DILR: logical reasoning",
        text: "47 original sets in 13 types, from arrangements and tournaments to routes and Venn diagrams, each with a timer, a scratch pad, a solution drawn step by step and a two-minute post-mortem. Drills for reading a clue exactly, telling must from could, and choosing where to start, and DILR replay to watch each deduction narrow the answers.",
      },
      {
        title: "DILR: data interpretation",
        text: "12 chart and table sets at CAT level, drawn from their numbers the way the exam draws them, with CAT's calculator in the player. Progress shows DI by picture and by question kind: reading, percentages, growth and ranges.",
      },
      {
        title: "Set Selection Arena",
        text: "Five sets you have not seen and 40 minutes, as in the exam. Pick where to start, solve, then see where the minutes went and whether your picks paid off.",
      },
      {
        title: "Your CAT year",
        text: "Preparing for CAT 2028 or 2029? Pick your year on You and the plan, phases and countdown are built back from its date.",
      },
      {
        title: "Study reminders",
        text: "Pick a time and get a nudge, by notification or email, only on days you haven't practised yet. One a day at most, with quiet hours and a week's pause.",
      },
      {
        title: "Progress with a skill map",
        text: "One tile per skill, from RC question kinds to LR set types, judged only once there are enough answers, with the one to start with marked.",
      },
      {
        title: "RC and VA practice",
        text: "Exam-style RC sets with every option explained, an RC of the day, and a daily VA drill with all four CAT types: para summary, sentence insertion, odd sentence out and para jumbles.",
      },
      {
        title: "Redo queue",
        text: "Questions you miss come back after 1, 3 and 7 days, until you get them right three times in a row.",
      },
      {
        title: "Timed VARC sectional",
        text: "A full 40-minute VARC section on a CAT-style screen: four RCs and eight VA questions, built from the practice library.",
      },
      {
        title: "Critical reasoning drill",
        text: "30 original questions in the six types XAT asks: assumption, strengthen, weaken, inference, flaw and paradox. Every option shows the trap it sets.",
      },
      {
        title: "Report card and percentile estimator",
        text: "Accuracy by question type, genre and difficulty, reading pace over time and the traps that cost you most; set a target percentile and turn any score into an estimated percentile.",
      },
      {
        title: "Mock analysis and weekly review",
        text: "A guided 15-minute review after any mock, and each weekend what improved, what slipped and one focus for next week.",
      },
      {
        title: "Learning from mistakes",
        text: "One next step at the top of Today, patterns in your misses, and a “Not sure” button so lucky guesses come back for a second look.",
      },
      {
        title: "Focus timer, offline and install",
        text: "A timer on any timetable block, the whole site without internet, and a daily reminder in your calendar.",
      },
      // Sync and Google sign-in show as live only in builds where they are switched on (VITE_API_ENABLED,
      // VITE_GOOGLE_SIGNIN), and as "next" until then.
      ...(API_ENABLED
        ? [
            {
              title: "Sync between devices",
              text: "Keep your progress the same on your phone and laptop without signing up: link a device by scanning a code, get everything back with a recovery code, and download or delete what the server has at any time.",
            },
          ]
        : []),
      ...(SIGNIN_ENABLED
        ? [
            {
              title: "Optional Google sign-in",
              text: "Keep using 99ile without an account, or sign in with Google so your synced progress is tied to your account instead of a recovery code.",
            },
          ]
        : []),
    ],
  },
  {
    title: "Next up",
    status: "January 2027",
    items: [
      {
        title: "A cloze drill",
        text: "The new Verbal Ability question from CAT 2026: a short passage with four blanks and one typed answer.",
      },
      {
        title: "Quant opens",
        text: "Topic by topic, starting with arithmetic, with a player that asks for an estimate first and shows why a method fits.",
      },
      {
        title: "New passages and sets every week",
        text: "More RC, LR and DI sets, so a daily student does not run out.",
      },
      ...(!API_ENABLED
        ? [
            {
              title: "Sync between devices",
              text: "Keep your plan and logs the same on your phone and laptop, without signing up: link a device with a code.",
            },
          ]
        : !SIGNIN_ENABLED
          ? [
              {
                title: "Optional Google sign-in",
                text: "Keep using 99ile without an account, or sign in with Google so your synced progress is tied to your account instead of a recovery code.",
              },
            ]
          : []),
    ],
  },
  {
    title: "Planned",
    status: "February to April 2027",
    items: [
      {
        title: "Picking up where you left off",
        text: "A home page that opens on what you were doing, a restart plan after a break, and an inbox in the app.",
      },
      {
        title: "Two more games that train how you think",
        text: "Rebuild the Table: a finished DI table with its numbers taken out, and the clues to put them back. Round Table with Clue Smith: you write the clues that leave exactly one seating, and the site checks them. Eight more games follow in May and June.",
      },
      {
        title: "One daily budget across sections",
        text: 'Say "I have 2 hours today" and the planner splits it across VARC, DILR and Quant, giving more time to your weakest section.',
      },
      {
        title: "The rest of Quant",
        text: "Algebra, geometry, numbers and modern maths, each with its own guide and drills.",
      },
      {
        title: "Flashcards and calendar export",
        text: "Every Error log entry becomes a card that comes back on a schedule, and your whole timetable in Google or Apple Calendar.",
      },
    ],
  },
  {
    title: "Later",
    status: "From May 2027",
    items: [
      {
        title: "Study groups and a doubt forum",
        text: "Small groups that keep each other going, and a place to ask about a question, with moderation from the start.",
      },
      {
        title: "Past-paper catalogue",
        text: "Every CAT RC and VA set from 2021 to 2025 by topic and question type, with links to free legitimate solutions.",
      },
      {
        title: "After the exam",
        text: "A B-school shortlist calculator from each IIM's published formula, an exam calendar with deadlines, and WAT and PI preparation.",
      },
      {
        title: "Explanations in Hindi",
        text: "For students more comfortable reading explanations in Hindi, when there is help to write them well.",
      },
    ],
  },
];
