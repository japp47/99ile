# Hold or Switch (F113), planned and built 27 Dec 2026, redesigned the same day

Decisions D128 to D131, D133 and D134 in `docs/analyze.md`. Research: `reports/What 99ile builds and markets first.md`.

## The problem
Students lose RC marks between the last two options, and a mock only says which one was right. It never says what their
own second thoughts are worth: how often they give up a right answer, and how often they refuse to leave a wrong one.
Most answer changes on multiple-choice tests go from wrong to right, yet people trust their first pick (Kruger, Wirtz
and Miller 2005), so "never change your answer" is a habit worth testing.

## What the student does
1. **Answers a question.** One short argument or one paragraph, one question, four options.
2. **Reads the case against that answer**, about 40 words, before any result. If the answer was right, the case is for
   the most tempting trap. If it was wrong, the case is for the right answer. The page never says which.
3. **Holds or switches.** Two equal tiles, one for each option. A 30-second clock runs down beside the case.
4. **If they hold, finds the trick:** taps the word where the argument goes wrong, or says "No trick".
5. **Sees what it was worth:** the marks (a switch moves the score by 4 either way), the cheat marked in yellow with one
   sentence on how it works, the reason the right option is right.

After it, two numbers no mock gives: **right answers kept** and **wrong answers let go**.

## Two places
- **`/hold`, the daily one.** One question a day, the same for everyone, numbered from 27 Dec 2026, no sign-up. It uses
  the 30 critical reasoning questions, because they are short enough for a phone. The result can be sent as one line:
  "Hold or Switch 12: held, found the trick, +3", with a link and no spoiler.
- **`/practice/hold`, from real passages.** 30 questions that one paragraph of one of our passages settles, dealt one
  after another: unseen first, then the ones lost longest ago.

## Rules for the cases (`docs/content/hold-cases.md`)
- **Everything in a trap case is true except the cheating words.** One place, up to about eight words, that a student
  can point at. A case for the right answer is true throughout.
- Both kinds have the same length, the same voice and the same habit of pointing at the text, so nobody can tell them
  apart by style. A test holds their lengths together.
- The case is for an option. It never says "you", never names a letter, never hints at the result.
- Each case stores a fingerprint of its question. If the question is edited, the test fails until the case is reread.

## Decisions made on the way
- **The clock does not decide.** At zero it turns red and keeps counting; nothing is submitted. Forty words take about
  12 to 15 seconds to read, a first-time visitor also reads the instructions, and an answer the clock gave would spoil
  the two numbers. The result says how long the decision took.
- **Switch means switch to the option argued for.** A free choice of all four would make "rescued" ambiguous.
- **"No trick" is the answer for a sound argument.** Asking for the cheat only when there is one would give the result away.
  A student who holds, says there is no trick, and is wrong has learned the best rule here: no cheat found is a
  reason to switch.
- **Nothing joins the redo queue or the accuracy numbers.** The student saw a case before deciding, so these answers are
  not the same as cold ones. They count as study for the day and the streak.
- **RC questions bring one paragraph, not the passage,** with a line of context where the paragraph needs it. The review
  links to the whole passage.

## Design (version 2, 27 Dec 2026, D133 and D134)
The first version put the case on a large ink panel. The owner said it looked odd, and it did: the text floated on bare
grey beside white cards, the four options vanished and a black slab took their place (a white slab in dark mode), and
"the case for B", "cheat" and "plays fair" had to be learned first.

**The one idea now is the exam's own moment: four options come down to two.** The same list stays from start to finish.
Two options fold away, the student's own turns blue, and the other one makes its argument inside its own tile.

```
Desktop                                                              Phone
Hold or Switch                      [ Today's question | Practice ]   Hold or Switch
┌ one white sheet ───────────────────────────────────────────────┐   [ Today's question | Practice ]
│ 1 Answer   2 Hold or switch   3 Result              Number 12  │   ┌ sheet: steps, text, question ┐
│ the argument, serif          A  my answer (blue)               │   │ A  my answer                 │
│                              B  the other option               │   │ B  the other option          │
│ what is asked, bold             Why switch to B?          ◔ 24 │   │    Why switch to B?     ◔ 24 │
│                                 forty words, large             │   │    forty words               │
│                              [  Hold A  ] [ Switch to B ]      │   │ [ Hold A ] [ Switch to B ]   │
└────────────────────────────────────────────────────────────────┘   └── stays above the tab bar ───┘
┌ Your pattern ▬▬▬▬▬ 2 of 5 ─────────────────────────────────────┐
```

- **Three numbered steps** on the sheet say what the round is and where the student is. The one-line rules show only
  until the first round is behind them.
- **What is asked stays in full ink through every step.** Under a short argument it ends the left side; beside a long
  paragraph it sits over the options, which stay in view while the paragraph scrolls.
- **Two equal buttons.** Neither is filled: a filled one would push one way. They stay in view, above the tab bar on a
  phone and at the foot of a short laptop screen (checked at 390, 820, 1366×768 and 1470).
- **The argument arrives a word at a time** (about two seconds, CSS delays), so it reads as somebody speaking. The ring
  starts to empty when it has finished. Under reduced motion it is simply there.
- **Looking for the trick,** the same words become small tiles on the same lines, so it is plain that they can be tapped
  and nothing moves. Arrow keys walk them.
- **The highlighter appears once in the argument, on the trick.** This is the moment the brand is about.
- **The result says what happened in a sentence,** with the marks beside it, then the same two options, now right and
  wrong. The reasons join the text on the left, so both sides carry something.
- **"Your pattern" is under the sheet from the first question,** five bars that fill, then two numbers and one thing to
  do about the side that is going worse (`holdAdvice`). It is the reason to answer a second question.
- **A second click of a double click is ignored,** because each step puts new buttons where the last ones were.
- 14 px minimum, 44 px targets for buttons; words in running text are exempt but get generous line height.

**Ways in.** The menu (a "Play" mark until today's question is done, then a tick), the landing bar on screens of 1400 px
and more, All pages, Today, VARC practice, the home page's first tile, search and History. On a phone it is in the menu,
and the Practice tab is lit while it is open.

## Words
- On the page: "argument", "Why switch to B?", "trick", "no trick". "Case", "cheat" and "fair" stay in the code and the
  content files only.
- Never "raises your score": no study shows it does. "Practise holding a right answer."
- Never "you should have"; the page says what happened and what it cost.

## Measured
Counts with no ids (`lib/usage.ts`): `hold:kept`, `hold:lost`, `hold:rescued`, `hold:stuck`, `hold:found`, and the same
with `hold-rc:` for practice; `hold:shared`, `hold:copied`; visits with `ref=hold`. The daily question is known from the
day, so a day's counts say how persuasive that day's case was.
- Under 20% of the first 100 first-timers back within a week: change the format.
- Under 5 visits for every 100 results sent: change the line that is sent.
- Hardly any right answers talked away: the cases are too weak.

## Not in this version
"41% switched" beside a question (needs enough answers), a case for a student's own article (live AI, inside the
existing generation), Quant and DILR versions, an archive of past days.
