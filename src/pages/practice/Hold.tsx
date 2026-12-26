import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ContentGate } from "../../components/Content";
import { Empty, LinkButton, Page, PageHeader } from "../../components/kit";
import { mediumDate, todayIso, uid } from "../../lib/date";
import { calm } from "../../lib/motion";
import type { HoldRun } from "../../lib/state";
import { useStore } from "../../lib/store";
import { countFeature, countFirst } from "../../lib/usage";
import { rcOfDay } from "../../practice/daily";
import {
  caseAgainst, caseWords, crQuestion, hits, HOLD_LINK, holdNumber, holdOfDay, holdShare, holdTally, marksOf, outcomeOf, practiceOrder, rcQuestion, rcRef,
  type HoldCase, type HoldQuestion, type Outcome, type Rate, type Shown,
} from "../../practice/hold";
import { LETTERS } from "../../practice/record";
import { Choice, ChoiceGroup, ReportLink, ReviewChoice, useElapsed } from "./common";

/**
 * Hold or Switch (F113, docs/design/hold-or-switch.md). The student answers, reads a short case against the answer, holds
 * or switches, and after holding looks for the place where the case cheats. `/hold` is the daily question, the same for
 * everyone; `/practice/hold` deals questions from our passages one after another. Both show the same round.
 */

/** The clock beside a case. It never decides anything: at zero it turns red and counts on (D128). */
const CASE_SECS = 30;
/** The case arrives a word at a time; its clock starts when the last word has. */
const WORD_MS = 45;
/** The two numbers appear once there are this many first tries behind them. */
const ENOUGH = 5;

const RULES = "Pick an answer, then read the case for a different one. It may be right, or it may cheat in one place. Hold your answer or switch.";

export default function Hold() {
  const [sp] = useSearchParams();
  const run = sp.get("run");
  return <ContentGate need={{ hold: "cr", cr: true }}>{(c) => (
    <Daily key={run ?? "today"} cases={c.holdCases} asked={run} question={(k) => { const item = c.crById(k.slice(3)); return item ? crQuestion(item) : null; }} />
  )}</ContentGate>;
}

function Daily({ cases, asked, question }: { cases: HoldCase[]; asked: string | null; question: (k: string) => HoldQuestion | null }) {
  const { state } = useStore();
  // Fixed while the page is open, so a round that crosses midnight stays the round it was.
  const [today] = useState(todayIso);
  const run = asked ? state.holdRuns.find((r) => r.id === asked) : state.holdRuns.find((r) => r.mode === "daily" && r.d === today);
  const kase = run ? cases.find((c) => c.k === run.k) : asked ? undefined : holdOfDay(cases, today);
  const q = kase ? question(kase.k) : null;
  const day = run?.d ?? today, old = day !== today;
  return (
    <Page>
      <PageHeader title="Hold or Switch" aside={<p className="pt-1 text-heading text-muted-foreground">Number {holdNumber(day)}{old && `, ${mediumDate(day)}`}</p>}>{RULES}</PageHeader>
      {kase && q
        ? <Round key={kase.k + day} kase={kase} q={q} mode="daily" day={day} run={run} after={(r) => (
            <>
              <ShareResult run={r} n={holdNumber(day)} />
              {old ? <LinkButton to="/hold" variant="secondary">Today’s question</LinkButton> : <LinkButton to="/practice/hold" variant="secondary">Practise on real passages</LinkButton>}
              {!old && <p className="w-full text-base text-muted-foreground">Everyone gets the same question. Number {holdNumber(day) + 1} comes tomorrow.</p>}
            </>
          )} />
        : <Empty action={<LinkButton to="/hold">Today’s question</LinkButton>}>That result is not on this device.</Empty>}
    </Page>
  );
}

/** Practice from the passages: one question after another, unseen ones first (`practiceOrder`). */
export function HoldPractice() {
  const [sp] = useSearchParams();
  const run = sp.get("run");
  return <ContentGate need={{ hold: "rc" }}>{(c) => <Deal key={run ?? "new"} cases={c.holdCases} asked={run} />}</ContentGate>;
}

function Deal({ cases, asked }: { cases: HoldCase[]; asked: string | null }) {
  const { state } = useStore();
  const navigate = useNavigate();
  const [today] = useState(todayIso);
  const order = (not?: string) => practiceOrder(cases.filter((c) => c.k !== not), state.holdRuns, rcOfDay(today).id);
  const past = asked ? state.holdRuns.find((r) => r.id === asked) : undefined;
  const [at, setAt] = useState(() => ({ k: past?.k ?? order()[0].k, run: past?.id ?? null as string | null, n: 0 }));
  const kase = cases.find((c) => c.k === at.k), ref = rcRef(at.k);
  const run = at.run ? state.holdRuns.find((r) => r.id === at.run) : undefined;
  const seen = new Set(state.holdRuns.filter((r) => r.mode === "practice").map((r) => r.k));
  const next = () => {
    if (asked) { navigate("/practice/hold", { replace: true }); return; }
    setAt({ k: order(at.k)[0].k, run: null, n: at.n + 1 });
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  return (
    <Page>
      <PageHeader title="Hold or Switch practice" back={{ to: "/varc/practice", label: "VARC practice" }}
        aside={<p className="pt-1 text-base text-muted-foreground tabular-nums">{cases.filter((c) => seen.has(c.k)).length} of {cases.length} seen</p>}>{RULES}</PageHeader>
      {kase && ref && (!asked || run)
        ? <ContentGate inline need={{ rc: [ref.set] }}>{(c) => (
            <Round key={at.k + at.n} kase={kase} q={rcQuestion(c.rcById(ref.set)!, ref.qi)} mode="practice" day={today} run={run} onDone={(id) => setAt((a) => ({ ...a, run: id }))}
              after={() => <><Button onClick={next}>Next question</Button><LinkButton to={`/practice/rc/${ref.set}`} variant="secondary">Read the whole passage</LinkButton></>} />
          )}</ContentGate>
        : <Empty action={<LinkButton to="/practice/hold">Practise a question</LinkButton>}>That result is not on this device.</Empty>}
    </Page>
  );
}

interface RoundProps { kase: HoldCase; q: HoldQuestion; mode: HoldRun["mode"]; day: string; run?: HoldRun; onDone?: (id: string) => void; after: (r: HoldRun) => ReactNode }

/**
 * One question from the first pick to the result. On a wide screen the text stays on the left and the right side is the
 * round; at the end the reasons join the text on the left, so both sides carry something.
 */
function Round({ kase, q, mode, day, run, onDone, after }: RoundProps) {
  const { state, update } = useStore();
  const [pick, setPick] = useState<number | null>(null);
  const [phase, setPhase] = useState<"pick" | "case" | "cheat">("pick");
  const [secs, setSecs] = useState(0);
  const step = run ? "result" : phase;
  const stage = useStage(step);

  const finish = (last: number, took: number, word?: number) => {
    const first = pick!, shown = caseAgainst(kase, q, first);
    const r: HoldRun = {
      id: uid(), d: day, k: kase.k, mode, first, last, was: first === q.answer, ok: last === q.answer, secs: took, v: kase.v,
      ...(word === undefined ? {} : { word }), ...(hits(shown.cheat, word) ? { found: true as const } : {}),
    };
    const name = mode === "daily" ? "hold:" : "hold-rc:";
    countFeature(name + outcomeOf(r));
    if (r.found) countFeature(name + "found");
    countFirst(state, "hold");
    update((st) => { st.holdRuns.push(r); });
    onDone?.(r.id);
  };

  return (
    <div className="grid items-start gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:grid-rows-[auto_1fr]">
      <Passage q={q} ctx={kase.ctx} mark={!!run} />
      <div ref={stage} tabIndex={-1} className="flex min-w-0 scroll-mt-[4.5rem] flex-col gap-5 outline-none lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:scroll-mt-10 lg:gap-6">
        {step === "pick" && (
          <>
            <h2 className="text-lg leading-snug font-semibold">{q.stem}</h2>
            <ChoiceGroup label="Options">
              {q.options.map((o, i) => <Choice key={i} mark={LETTERS[i]} checked={pick === i} onClick={() => setPick(i)}>{o.t}</Choice>)}
            </ChoiceGroup>
            <Button size="lg" className="self-start max-sm:w-full" disabled={pick === null} onClick={() => setPhase("case")}>This is my answer</Button>
          </>
        )}
        {(step === "case" || step === "cheat") && pick !== null && (
          <Facing q={q} pick={pick} shown={caseAgainst(kase, q, pick)} looking={step === "cheat"}
            onHold={(s) => { setSecs(s); setPhase("cheat"); }} onSwitch={(s, to) => finish(to, s)} onWord={(w) => finish(pick, secs, w)} />
        )}
        {run && <Result kase={kase} q={q} run={run} after={after(run)} />}
      </div>
      {run && <Reasons q={q} run={run} />}
    </div>
  );
}

/** Moves the reader to each new step: focus for a screen reader, and on a phone the top of the step comes into view. */
function useStage(step: string) {
  const el = useRef<HTMLDivElement>(null), shown = useRef(step);
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    const box = el.current;
    if (!box) return;
    box.focus({ preventScroll: true });
    // Side by side with the text, the step is usually in view already; on a phone it always goes to the top, because the
    // case and both choices only just fit between the bars.
    const top = box.getBoundingClientRect().top, wide = matchMedia("(min-width: 64rem)").matches;
    if (!wide || top < 0 || top > window.innerHeight * 0.35) box.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
  }, [step]);
  return el;
}

/** What the question is about. Once the round is over, the words that settle it are marked. */
function Passage({ q, ctx, mark }: { q: HoldQuestion; ctx?: string; mark: boolean }) {
  return (
    <section aria-label={q.from ? "The paragraph" : "The argument"} className={cn("flex min-w-0 flex-col gap-3", !mark && "lg:sticky lg:top-10")}>
      {q.from && <p className="text-sm text-muted-foreground">Paragraph {q.from.para} of {q.from.paras}, from <cite>{q.from.title}</cite></p>}
      {ctx && <p className="text-base text-foreground/80">{ctx}</p>}
      <p className="text-reading lg:text-[1.25rem]">{mark ? marked(q.text, q.lines) : q.text}</p>
    </section>
  );
}

/** The text with each of `lines` in the highlighter. */
function marked(text: string, lines: string[]): ReactNode {
  const spans = lines.map((l) => [text.indexOf(l), l.length]).filter(([at]) => at >= 0).sort((a, b) => a[0] - b[0]);
  const out: ReactNode[] = [];
  let from = 0;
  spans.forEach(([at, len]) => { if (at < from) return; out.push(text.slice(from, at), <mark key={at} className="hl text-inherit">{text.slice(at, at + len)}</mark>); from = at + len; });
  return [...out, text.slice(from)];
}

/** Each step puts new buttons where the last ones were, so the second half of a double click must not answer the next step. */
const once = (go: () => void) => (e: MouseEvent) => { if (e.detail < 2) go(); };

/** The case against the pick, the decision, and, after holding, the hunt for the cheat in the same words. */
function Facing({ q, pick, shown, looking, onHold, onSwitch, onWord }: {
  q: HoldQuestion; pick: number; shown: Shown; looking: boolean; onHold: (secs: number) => void; onSwitch: (secs: number, to: number) => void; onWord: (word?: number) => void;
}) {
  const words = caseWords(shown.t);
  const [moving] = useState(() => !calm());
  const [start, setStart] = useState<number | null>(moving ? null : Date.now());
  const [word, setWord] = useState<number | null>(null);
  useEffect(() => {
    if (start !== null) return;
    const t = setTimeout(() => setStart(Date.now()), words.length * WORD_MS + 200);
    return () => clearTimeout(t);
  }, [start, words.length]);
  const took = () => (start === null ? 0 : Math.round((Date.now() - start) / 1000));
  return (
    <>
      <p className="text-base text-muted-foreground">{q.stem}</p>
      <CasePanel title={`The case for ${LETTERS[shown.option]}`} aside={looking ? null : <CaseClock start={start} />}>
        {looking
          ? <WordPicker words={words} word={word} onWord={setWord} />
          : words.map((w, i) => (
              <span key={i}><span className={cn(moving && "animate-in fade-in-0 fill-mode-both")} style={moving ? { animationDelay: `${i * WORD_MS}ms`, animationDuration: "200ms" } : undefined}>{w}</span> </span>
            ))}
      </CasePanel>
      {looking ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="text-heading font-semibold">You held {LETTERS[pick]}. Does this case cheat?</h2>
            <p className="text-base text-foreground/80">If it does, tap the word where. If every step holds, say it plays fair.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button disabled={word === null} onClick={once(() => onWord(word!))}>{word === null ? "It cheats here" : <>It cheats at “{bare(words[word])}”</>}</Button>
            <Button variant="secondary" onClick={once(() => onWord())}>It plays fair</Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Hold or switch">
          <Tile title={`Hold ${LETTERS[pick]}`} onClick={once(() => onHold(took()))}>{q.options[pick].t}</Tile>
          <Tile title={`Switch to ${LETTERS[shown.option]}`} onClick={once(() => onSwitch(took(), shown.option))}>{q.options[shown.option].t}</Tile>
        </div>
      )}
    </>
  );
}

/** The one inverted surface on the page: the voice arguing with the student. */
function CasePanel({ title, aside, children, foot }: { title: string; aside?: ReactNode; children: ReactNode; foot?: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3 rounded-2xl bg-foreground px-5 py-4.5 text-background sm:gap-4 sm:px-7 sm:py-6">
      <div className="flex min-h-8 items-center justify-between gap-4">
        <h2 className="text-base font-semibold">{title}</h2>
        {aside}
      </div>
      <div className="text-[1.1875rem] leading-[1.65] font-medium tracking-[-0.005em] lg:text-[1.375rem]">{children}</div>
      {foot}
    </section>
  );
}

function CaseClock({ start }: { start: number | null }) {
  const gone = useElapsed(start !== null, start ?? Date.now());
  const left = CASE_SECS - (start === null ? 0 : gone);
  return (
    <span role="timer" aria-label={left >= 0 ? `${left} seconds left` : `${-left} seconds over`}
      className={cn("inline-flex h-8 min-w-12 items-center justify-center rounded-md px-2.5 text-base font-semibold tabular-nums", left < 0 ? "bg-background text-danger" : "bg-background/15")}>
      {left < 0 ? `+${-left}` : left}
    </span>
  );
}

const bare = (w: string) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** The case's words as targets, on the lines they were already on. Tab reaches the group; the arrow keys walk the words. */
function WordPicker({ words, word, onWord }: { words: string[]; word: number | null; onWord: (i: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const onKeyDown = (e: KeyboardEvent) => {
    const to = e.key === "Home" ? 0 : e.key === "End" ? words.length - 1 : STEP[e.key] ? Math.min(words.length - 1, Math.max(0, at + STEP[e.key])) : null;
    if (to === null) return;
    e.preventDefault();
    setAt(to);
    box.current?.querySelectorAll("button")[to]?.focus();
  };
  return (
    <div ref={box} role="group" aria-label="The words of the case" onKeyDown={onKeyDown}>
      {words.map((w, i) => (
        <span key={i}><button type="button" tabIndex={i === at ? 0 : -1} aria-pressed={word === i} onClick={() => { setAt(i); onWord(i); }}
          className={cn("-mx-1 cursor-pointer rounded-md px-1 text-left transition-colors hover:bg-background/20 focus-visible:ring-2 focus-visible:ring-background focus-visible:outline-none", word === i && "bg-background text-foreground hover:bg-background")}>{w}</button> </span>
      ))}
    </div>
  );
}

/** Two of these, never a filled one: a filled button would push the student one way. */
function Tile({ title, onClick, children }: { title: string; onClick: (e: MouseEvent) => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick}
      className="flex cursor-pointer flex-col gap-1 rounded-xl bg-card px-5 py-3.5 text-left sm:min-h-24 sm:py-4 ring-1 ring-border transition-[box-shadow,background-color] ring-inset hover:bg-accent hover:ring-2 hover:ring-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none">
      <span className="text-heading font-bold">{title}</span>
      <span className="text-base text-foreground/80">{children}</span>
    </button>
  );
}

const SAID: Record<Outcome, [title: string, worth: string]> = {
  kept: ["You kept a right answer.", "Switching would have cost you 4 marks."],
  lost: ["It talked you out of a right answer.", "Holding was worth 4 marks more."],
  rescued: ["You let go of a wrong answer.", "Switching gained you 4 marks."],
  stuck: ["The case was right, and you held.", "Switching would have gained you 4 marks."],
};

function Result({ kase, q, run, after }: { kase: HoldCase; q: HoldQuestion; run: HoldRun; after: ReactNode }) {
  const { state } = useStore();
  const out = outcomeOf(run), shown = caseAgainst(kase, q, run.first);
  // A question edited since keeps its result, without pointing at a word that may have moved.
  const tapped = run.word !== undefined && run.v === kase.v ? run.word : null;
  return (
    <>
      <div className="flex items-start justify-between gap-6">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h2 className="text-title font-bold text-balance">{SAID[out][0]}</h2>
          <p className="text-base text-foreground/80">{SAID[out][1]} {run.secs > CASE_SECS ? `You decided in ${run.secs} seconds, past the 30.` : `You decided in ${Math.max(1, run.secs)} ${run.secs > 1 ? "seconds" : "second"}.`}</p>
        </div>
        <p className={cn("shrink-0 text-[2.75rem] leading-none font-extrabold tracking-tight tabular-nums", run.ok ? "text-success" : "text-danger")} aria-label={run.ok ? "Plus 3 marks" : "Minus 1 mark"}>{marksOf(run)}</p>
      </div>

      <CasePanel title={`The case for ${LETTERS[shown.option]}`} foot={<p className="border-t border-background/20 pt-4 text-base leading-relaxed text-background/85">{verdict(shown, run, tapped)}</p>}>
        <ShownCase shown={shown} tapped={tapped} />
      </CasePanel>

      <Numbers runs={state.holdRuns} />
      <div className="flex flex-wrap items-center gap-3">{after}</div>
    </>
  );
}

/** Why the answer is the answer, then every option with its reason, folded. */
function Reasons({ q, run }: { q: HoldQuestion; run: HoldRun }) {
  const right = q.options[q.answer];
  return (
    <section aria-labelledby="why-h" className="flex min-w-0 flex-col gap-5 lg:col-start-1 lg:row-start-2">
      <div className="flex flex-col gap-2">
        <h2 id="why-h" className="text-heading font-semibold">Why {LETTERS[q.answer]} is right</h2>
        <p className="text-base font-medium">{right.t}</p>
        <p className="text-base text-foreground/80">{right.why}</p>
        {q.rule && <p className="text-base text-foreground/80">{q.rule}</p>}
      </div>
      <details className="group rounded-xl bg-muted/70 px-5 py-3.5">
        <summary className="min-h-7 cursor-pointer text-base font-medium">All four options, explained</summary>
        <ul className="flex flex-col gap-2.5 pt-4 pb-1.5">
          {q.options.map((o, i) => (
            <ReviewChoice key={i} mark={LETTERS[i]} state={i === q.answer ? "right" : i === run.last ? "wrong" : "plain"} why={o.why}
              tags={<>{i === run.first && <Badge variant="secondary">Your first pick</Badge>}{i === run.last && i !== run.first && <Badge variant="secondary">You switched to this</Badge>}</>}>{o.t}</ReviewChoice>
          ))}
        </ul>
      </details>
      <ReportLink what={`Hold or Switch: ${q.k}`} item={q.k} />
    </section>
  );
}

/** One or two sentences under the case: how it cheats, or that it does not, and what the student made of it. */
function verdict(shown: Shown, run: HoldRun, tapped: number | null): string {
  const word = tapped === null ? null : bare(caseWords(shown.t)[tapped] ?? "");
  if (shown.cheat) {
    const made = !run.ok ? "" : run.found ? "You found it. " : word ? `You tapped “${word}”; the cheat is marked. ` : "You said it plays fair; the cheat is marked. ";
    return made + shown.why;
  }
  if (run.ok) return "This case plays fair. Every step of it holds, so switching was right.";
  return word ? `This case plays fair: “${word}” holds, and so does the rest. Look again at your own answer when that happens.`
    : "This case plays fair, and you said so. When you cannot find the cheat in a case against you, that is the reason to switch.";
}

/** The case after the round: the cheat in the highlighter, and the word the student tapped when it was another one. */
function ShownCase({ shown, tapped }: { shown: Shown; tapped: number | null }) {
  const words = caseWords(shown.t), [from, to] = shown.cheat ?? [-1, -1];
  const missed = tapped !== null && !hits(shown.cheat, tapped);
  const part = (a: number, b: number) => words.slice(a, b).map((w, i) => (
    <span key={a + i}>{missed && a + i === tapped ? <span className="underline decoration-background/60 decoration-dashed underline-offset-[6px]">{w}</span> : w}{a + i < b - 1 ? " " : ""}</span>
  ));
  if (from < 0) return <p>{part(0, words.length)}</p>;
  return <p>{part(0, from)} <mark className="rounded-sm bg-highlight box-decoration-clone px-1 py-0.5 text-highlight-foreground">{part(from, to + 1)}</mark> {part(to + 1, words.length)}</p>;
}

/** What no mock says: how often right answers were kept, and wrong ones let go. Counts, not percentages: they are small. */
function Numbers({ runs }: { runs: HoldRun[] }) {
  const { kept, left } = holdTally(runs), n = kept.of + left.of;
  if (n < ENOUGH) {
    const more = ENOUGH - n;
    return <p className="text-base text-muted-foreground">After {more} more question{more > 1 ? "s" : ""} you will see two numbers here: how often you keep a right answer, and how often you let go of a wrong one.</p>;
  }
  const one = (r: Rate, label: string, none: string) => (
    <div className="flex min-w-0 flex-1 basis-44 flex-col gap-0.5">
      <dd className="order-first text-title font-bold tabular-nums">{r.of ? `${r.n} of ${r.of}` : none}</dd>
      <dt className="text-base text-muted-foreground">{label}</dt>
    </div>
  );
  return <dl className="flex flex-wrap gap-x-8 gap-y-4 rounded-xl bg-card px-5 py-4.5">{one(kept, "right answers kept", "None yet")}{one(left, "wrong answers let go", "None yet")}</dl>;
}

/** Sends the result as one line that gives nothing away: the phone's own share sheet, or a copy where there is none. */
function ShareResult({ run, n }: { run: HoldRun; n: number }) {
  const [said, setSaid] = useState("");
  const text = holdShare(run, n), sheet = typeof navigator.share === "function";
  const copy = () => navigator.clipboard.writeText(`${text}\n${HOLD_LINK}`).then(() => { setSaid("Copied"); countFeature("hold:copied"); setTimeout(() => setSaid(""), 2500); }, () => setSaid("Could not copy"));
  const send = () => (sheet ? navigator.share({ text, url: HOLD_LINK }).then(() => countFeature("hold:shared"), () => undefined) : copy());
  return <Button onClick={() => { void send(); }}><span aria-live="polite">{said || (sheet ? "Send this result" : "Copy this result")}</span></Button>;
}
