# Hold or Switch cases

`content/hold/cr.json` (the daily question, from `content/cr/items.json`) and `content/hold/rc.json` (practice, from the RC passages). Joined and typed in `src/practice/hold.ts`; checked by `src/practice/hold.content.test.ts`. Design: `docs/design/hold-or-switch.md`.

On the page a case is called an argument, its cheat a trick, and a fair case one with no trick (D134).

## One case

```json
{
  "k": "cr:CR-01",
  "v": "3f2a91bc",
  "trap": 3,
  "lure": { "t": "…about 40 words for option 3…", "cheat": "depends on", "why": "How the cheat works." },
  "fair": "…about 40 words for the right option…"
}
```

- `k`: the question: `cr:<id>`, or `rc:<set>:<question, from 0>`.
- `v`: the question's fingerprint (`holdVersion`). When a question is edited the test fails and prints the new one. **Reread both cases before pasting it in.**
- `trap`: the wrong option that tempts most, from 0. A student who picks the right answer meets the case for this one.
- `lure`: the case for the trap. `cheat` is an exact piece of `t`, found once in it, up to 9 words. `why` says how the cheat works in at most 32 words.
- `fair`: the case for the right answer. A student who picks any wrong option meets this one.
- `ctx` (RC only): one line a reader needs because only one paragraph is shown.
- `since`: for a new daily case, the day after it is published (`practice/daily.ts`).

## Writing them
1. **A trap case is true except for the cheating words.** Check every other claim against the text. If a second thing is wrong, a student can tap it and be marked wrong for a good answer.
2. **A fair case is true throughout,** and makes the reason itself, not a hint at it.
3. **32 to 48 words each,** and the two in a pair within 10 words of each other.
4. **Same voice for both:** short plain sentences that point at the text. No "you should", no letters ("option C"), no "clearly" or "obviously".
5. **The cheat is a move students fall for in CAT:** some to all, may to must, needed to enough, one view given to another person, one school to every school, less than others to less than before.
6. No pronoun for a person whose pronoun the text does not give.
7. Read the pair cold a day later. If you can tell which is which from the style, rewrite it.

## Before a promoted launch
Show ten students only the cases, without the questions, and ask which ones cheat. Rewrite any that most of them get right from style alone.
