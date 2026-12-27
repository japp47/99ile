# How 99ile's code is written

Written 27 Dec 2026, after a review of the whole repository (D135 to D141 in `docs/analyze.md`). The rules a tool can check are checked by the tool; this page is for the rest.

## Before a change is done
```
npm run format:check   # npm run format fixes it
npm run lint           # no warnings allowed
npm run typecheck      # the site, the extension, the scripts and the Pages Function
npm test
npm run build && npm run size
```
CI runs the same list. For the server: `cd server && gofmt -l . && go vet ./... && go test ./...`, with `TEST_DATABASE_URL` for the integration tests. Packages are tested at the same time on one database, so a test that plans or sends reminders first takes the queue for itself (`dbtest.Alone`; `testDB` and `notifyServer` do it).

`src/pages.new.test.ts` and `src/pages.used.test.ts` open every page as a new student and as one with practice behind them, and fail on an error screen, a missing heading or anything React complains about. **A new page goes into `PAGES` in `src/test/pages.tsx`.**

## Where things go
| What | Where |
|---|---|
| A page | `src/pages`, wrapped in `page()` in `App.tsx` |
| A part used by one page | in that page's file, or beside it (`pages/practice/panes.tsx`) |
| A part used by two pages | `src/components` |
| Scoring, planning, picking, reports | `src/practice`, `src/planner`: plain TypeScript, no React, tested |
| Storage, sync, dates, text, network | `src/lib` |
| Words and lists that change without code | `src/data`, `src/sections`, `content/` |

Move something out of its file when a second place needs it, not before. A long file that reads top to bottom is better than five short ones that must be read together.

## Use what is there
| For | Use |
|---|---|
| Page, header, section, field, tabs, sideways scrolling | `components/kit.tsx`, `SideScroll` |
| "Are you sure?" | `Confirm` |
| Pick one from a few words | `Chips`; for answers and options, `ChoiceGroup` (arrow keys, one tab stop) |
| A part the page works without | `Optional`; `Quiet` for one that shows nothing |
| A panel opened by a tap | `lazyReady` in `lib/pageLoad.tsx`, fetched ahead with `whenIdle` |
| Reading or writing browser storage | `readJson`, `writeJson` in `lib/storage.ts`; `usePref` for a preference |
| "a, b and c" | `andList` in `lib/text.ts` |
| A form's values | `field`, `wholeNumber` in `lib/form.ts` |

## State
- What a student did lives in `AppState` and changes only through `update(fn)`. Everything read from storage, a backup or the server goes through `normalize()`.
- What can be worked out is worked out while drawing, not kept in state or set from an effect.
- One value per question. "Loading", "failed" and the data are one union (`{ status: "loading" } | …`), never three flags: search once said "Searching…" for good because its flags disagreed.
- An effect that waits for something ignores the answer once it is cleaned up, and every `lazy` or network call has something to show when it fails.
- State that belongs to one page stays there. No state library: the store is one context, and with a year of practice behind it a tick on Today paints in about 120 ms on a phone-sized Chrome slowed four times.

## What we do not trust
- **Storage and sync.** Never write over something that could not be read. Never take "not here" for "deleted" (`reconcile` in `lib/sync/ledger.ts`). Carry along fields and kinds a newer version wrote.
- **Addresses.** An outside link opens only if it is `http` or `https`. A return page stays on this site (`safeNext`, in the browser and on the server).
- **Text from students, pages and models** is drawn as text. No `innerHTML`, `dangerouslySetInnerHTML` or `eval` anywhere in `src/`.
- **The browser.** Limits, ownership and prices are checked on the server. Nothing secret goes into a `VITE_` variable: they are all public.
- **SQL** is constant text with `$1` parameters. A name that must vary comes from a fixed list in the code.
- A limit kept on both sides (article length, body size) is held together by `server/cmd/api/contract_test.go`.

## Errors
- A page that breaks shows its error inside the layout, so the menu stays (`RouteError inside`). A code file missing after a deploy reloads once.
- Say what happened, that the work is safe if it is, and what to do next. Never a code or a raw message.
- Work that could not be saved is said at once, on every page (`SaveNotice`).

## Speed
- The main script has a budget (155 KB gzipped) and every page loads its own code. Before importing into a page, ask what it brings: importing the DILR guides to learn whether one existed cost the practice pages 11 KB.
- Anything not needed for the first screen waits for `whenIdle`.
- React holds a lazy part back for up to 300 ms after its placeholder shows. `page()` and `lazyReady()` avoid that; plain `lazy` is for parts nobody waits for.
- Measure on a slow phone (Chrome, 4× slower CPU, slow 4G) before and after. A change that does not show in the numbers is not a speed-up.

## Types and lint
- `strict`, plus unused code, missing returns and missing `override` are errors. Types say what is true: no `any`, no `!` where a check is possible. A cast needs the reason beside it.
- `eslint-disable` covers one line and gives its reason.
- Not on yet: `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` and the React Compiler rules (`eslint.config.js` says why).

## Comments
Plain words, for the next person: why it is so, what breaks otherwise, and the decision's number if it has one. Not what the line does.
