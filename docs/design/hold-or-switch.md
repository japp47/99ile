# Hold or Switch (F113), planned and built 27 Dec 2026

Decisions D128 to D131 in `docs/analyze.md`. Research: `reports/What 99ile builds and markets first.md`.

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
4. **If they hold, finds the cheat:** taps the word where the case cheats, or says "It plays fair".
5. **Sees what it was worth:** the marks (a switch moves the score by 4 either way), the cheat marked in yellow with one
   sentence on how it works, the reason the right option is right.

After it, two numbers no mock gives: **right answers kept** and **wrong answers let go**.

## Two places
- **`/hold`, the daily one.** One question a day, the same for everyone, numbered from 27 Dec 2026, no sign-up. It uses
  the 30 critical reasoning questions, because they are short enough for a phone. The result can be sent as one line:
  "Hold or Switch 12: held, found the cheat, +3", with a link and no spoiler.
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
- **"It plays fair" is the answer for no cheat.** Asking for the cheat only when there is one would give the result away.
  A student who holds, says the case plays fair, and is wrong has learned the best rule here: no cheat found is a
  reason to switch.
- **Nothing joins the redo queue or the accuracy numbers.** The student saw a case before deciding, so these answers are
  not the same as cold ones. They count as study for the day and the streak.
- **RC questions bring one paragraph, not the passage,** with a line of context where the paragraph needs it. The review
  links to the whole passage.

## Design
**The one bold thing is the opponent.** The case is set large on an ink panel, the page's only inverted surface: paper
for the question, ink for the voice arguing with you. Everything else stays quiet.

```
Phone (390)                        Desktop (1440)
Hold or Switch   Number 12         Hold or Switch                        Number 12
[ the argument, serif ]            [ the argument, serif ]  | [ INK PANEL          24 ]
[ INK PANEL            24 ]        [ sticky, stays while  ]  | [ The case for D         ]
[ The case for D          ]        [ the right side       ]  | [ forty words, large     ]
[ forty words, large      ]        [ changes              ]  | [ Hold B  ] [ Switch to D ]
[ Hold B                  ]
[ Switch to D             ]
```

- **Two equal tiles.** Neither is filled: a filled button would push one way. Each tile carries its option's words.
- **The case arrives a word at a time** (about two seconds, CSS delays, so nothing has to load first), so it reads as somebody speaking. The clock starts
  when it has finished. Under reduced motion it is simply there.
- **Looking for the cheat,** the same words become targets on the same lines, so nothing moves. Arrow keys walk them.
- **The highlighter appears once, on the cheat.** This is the moment the brand is about: the line that proves it.
- **The result says what happened in a sentence,** with the marks beside it. No confetti, no score ring.
- On a phone each step scrolls to the top; the argument stays one scroll up. On a wide screen the reasons join the argument
  on the left at the end, so both sides carry something.
- **A second click of a double click is ignored,** because each step puts new buttons where the last ones were.
- 14 px minimum, 44 px targets for buttons; words in running text are exempt but get generous line height.

## Words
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
