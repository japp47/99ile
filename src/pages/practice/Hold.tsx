import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode, type Ref } from "react";
import { NavLink, useNavigate, useSearchParams } from "react-router-dom";
import { Check, X } from "lucide-react";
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
  caseAgainst,
  caseWords,
  crQuestion,
  hits,
  HOLD_ENOUGH,
  HOLD_LINK,
  holdAdvice,
  holdNumber,
  holdOfDay,
  holdShare,
  holdTally,
  marksOf,
  outcomeOf,
  practiceOrder,
  rcQuestion,
  rcRef,
  type HoldCase,
  type HoldQuestion,
  type Outcome,
  type Rate,
  type Shown,
} from "../../practice/hold";
import { LETTERS } from "../../practice/record";
import { ChoiceGroup, ReportLink, ReviewChoice, useElapsed } from "./common";

/**
 * Hold or Switch (F113, docs/design/hold-or-switch.md). The student answers, reads a short argument for a different
 * option, holds or switches, and after holding looks for the trick in it. `/hold` is the daily question, the same for
 * everyone; `/practice/hold` deals questions from our passages one after another. Both show the same round.
 *
 * The round is one list from start to finish: four options, then the last two in the places they already had, the other
 * one making its argument inside its own tile (D133).
 */

/** The clock beside an argument. It never decides anything: at zero it turns red and counts on (D128). */
const CASE_SECS = 30;
/** The argument arrives a word at a time; its clock starts when the last word has. */
const WORD_MS = 45;

/** Told until the first round is behind them; after that the three steps on the sheet are enough. */
const RULES = "Pick an answer. We argue for another, soundly or with a trick. Then hold, or switch.";
const useRules = () => {
  const { state } = useStore();
  return useState(() => (state.holdRuns.length ? undefined : RULES))[0];
};

/** The daily question and the practice ones are two sides of one page. */
function Sides() {
  const side = ({ isActive }: { isActive: boolean }) =>
    cn(
      "flex h-10 flex-1 items-center justify-center rounded-md px-4 text-base font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
      isActive ? "bg-card font-semibold text-foreground" : "text-foreground/75 hover:text-foreground",
    );
  return (
    <nav aria-label="Hold or Switch" className="flex rounded-lg bg-secondary p-1 max-sm:w-full">
      <NavLink to="/hold" className={side}>
        Today’s question
      </NavLink>
      <NavLink to="/practice/hold" className={side}>
        Practice
      </NavLink>
    </nav>
  );
}

export default function Hold() {
  const [sp] = useSearchParams();
  const run = sp.get("run");
  return (
    <ContentGate need={{ hold: "cr", cr: true }}>
      {(c) => (
        <Daily
          key={run ?? "today"}
          cases={c.holdCases}
          asked={run}
          question={(k) => {
            const item = c.crById(k.slice(3));
            return item ? crQuestion(item) : null;
          }}
        />
      )}
    </ContentGate>
  );
}

function Daily({
  cases,
  asked,
  question,
}: {
  cases: HoldCase[];
  asked: string | null;
  question: (k: string) => HoldQuestion | null;
}) {
  const { state } = useStore();
  const rules = useRules();
  // Fixed while the page is open, so a round that crosses midnight stays the round it was.
  const [today] = useState(todayIso);
  const run = asked
    ? state.holdRuns.find((r) => r.id === asked)
    : state.holdRuns.find((r) => r.mode === "daily" && r.d === today);
  const kase = run ? cases.find((c) => c.k === run.k) : asked ? undefined : holdOfDay(cases, today);
  const q = kase ? question(kase.k) : null;
  const day = run?.d ?? today,
    old = day !== today;
  return (
    <Page className="gap-7 lg:gap-8">
      <PageHeader title="Hold or Switch" aside={<Sides />}>
        {rules}
      </PageHeader>
      {kase && q ? (
        <Round
          key={kase.k + day}
          kase={kase}
          q={q}
          mode="daily"
          day={day}
          run={run}
          label={`Number ${holdNumber(day)}${old ? `, ${mediumDate(day)}` : ""}`}
          after={(r) => (
            <>
              <ShareResult run={r} n={holdNumber(day)} />
              {old ? (
                <LinkButton to="/hold" variant="secondary">
                  Today’s question
                </LinkButton>
              ) : (
                <LinkButton to="/practice/hold" variant="secondary">
                  Practise more
                </LinkButton>
              )}
              {!old && (
                <p className="w-full text-base text-muted-foreground">
                  Everyone gets this question today. Number {holdNumber(day) + 1} comes tomorrow.
                </p>
              )}
            </>
          )}
        />
      ) : (
        <Empty action={<LinkButton to="/hold">Today’s question</LinkButton>}>That result is not on this device.</Empty>
      )}
    </Page>
  );
}

/** Practice from the passages: one question after another, unseen ones first (`practiceOrder`). */
export function HoldPractice() {
  const [sp] = useSearchParams();
  const run = sp.get("run");
  return (
    <ContentGate need={{ hold: "rc" }}>
      {(c) => <Deal key={run ?? "new"} cases={c.holdCases} asked={run} />}
    </ContentGate>
  );
}

function Deal({ cases, asked }: { cases: HoldCase[]; asked: string | null }) {
  const { state } = useStore();
  const rules = useRules();
  const navigate = useNavigate();
  const [today] = useState(todayIso);
  const order = (not?: string) =>
    practiceOrder(
      cases.filter((c) => c.k !== not),
      state.holdRuns,
      rcOfDay(today).id,
    );
  const past = asked ? state.holdRuns.find((r) => r.id === asked) : undefined;
  const [at, setAt] = useState(() => ({ k: past?.k ?? order()[0].k, run: past?.id ?? (null as string | null), n: 0 }));
  const kase = cases.find((c) => c.k === at.k),
    ref = rcRef(at.k);
  const run = at.run ? state.holdRuns.find((r) => r.id === at.run) : undefined;
  const seen = new Set(state.holdRuns.filter((r) => r.mode === "practice").map((r) => r.k));
  const next = () => {
    if (asked) {
      navigate("/practice/hold", { replace: true });
      return;
    }
    setAt({ k: order(at.k)[0].k, run: null, n: at.n + 1 });
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  return (
    <Page className="gap-7 lg:gap-8">
      <PageHeader title="Hold or Switch" aside={<Sides />}>
        {rules}
      </PageHeader>
      {kase && ref && (!asked || run) ? (
        <ContentGate inline need={{ rc: [ref.set] }}>
          {(c) => (
            <Round
              key={at.k + at.n}
              kase={kase}
              q={rcQuestion(c.rcById(ref.set)!, ref.qi)}
              mode="practice"
              day={today}
              run={run}
              label={`${cases.filter((x) => seen.has(x.k)).length} of ${cases.length} seen`}
              onDone={(id) => setAt((a) => ({ ...a, run: id }))}
              after={() => (
                <>
                  <Button onClick={next}>Next question</Button>
                  <LinkButton to={`/practice/rc/${ref.set}`} variant="secondary">
                    Read the whole passage
                  </LinkButton>
                </>
              )}
            />
          )}
        </ContentGate>
      ) : (
        <Empty action={<LinkButton to="/practice/hold">Practise a question</LinkButton>}>
          That result is not on this device.
        </Empty>
      )}
    </Page>
  );
}

interface RoundProps {
  kase: HoldCase;
  q: HoldQuestion;
  mode: HoldRun["mode"];
  day: string;
  label: string;
  run?: HoldRun;
  onDone?: (id: string) => void;
  after: (r: HoldRun) => ReactNode;
}

/**
 * One question from the first pick to the result, on one sheet: the text and what is asked on the left, the answers on
 * the right. At the end the reasons join the text, so both sides carry something. What the student's choices add up to
 * sits under the sheet from the first question on.
 */
function Round({ kase, q, mode, day, label, run, onDone, after }: RoundProps) {
  const { state, update } = useStore();
  const [pick, setPick] = useState<number | null>(null);
  const [phase, setPhase] = useState<"pick" | "case" | "cheat">("pick");
  const [start, setStart] = useState<number | null>(null);
  const [secs, setSecs] = useState(0);
  const [word, setWord] = useState<number | null>(null);
  const step = run ? "result" : phase;
  const { stage, stem } = useStage(step);
  const first = run ? run.first : phase === "pick" ? null : pick;
  const shown = first === null ? null : caseAgainst(kase, q, first);

  const finish = (last: number, took: number, tapped?: number) => {
    const r: HoldRun = {
      id: uid(),
      d: day,
      k: kase.k,
      mode,
      first: pick!,
      last,
      was: pick === q.answer,
      ok: last === q.answer,
      secs: took,
      v: kase.v,
      ...(tapped === undefined ? {} : { word: tapped }),
      ...(hits(shown!.cheat, tapped) ? { found: true as const } : {}),
    };
    const name = mode === "daily" ? "hold:" : "hold-rc:";
    countFeature(name + outcomeOf(r));
    if (r.found) countFeature(name + "found");
    countFirst(state, "hold");
    update((st) => {
      st.holdRuns.push(r);
    });
    onDone?.(r.id);
  };
  // A long paragraph would push what is asked off the screen, so there it sits over the options, which stay in view.
  const beside = !!q.from && !run;
  const took = () => (start === null ? 0 : Math.round((Date.now() - start) / 1000));
  // A question edited since keeps its result, without pointing at a word that may have moved.
  const tapped = run && run.word !== undefined && run.v === kase.v ? run.word : null;

  return (
    <>
      <div className="flex flex-col gap-6 rounded-2xl bg-card p-4 sm:p-7 lg:gap-8 lg:p-9">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <Steps at={step === "pick" ? 0 : step === "result" ? 2 : 1} />
          <p className="text-base text-muted-foreground tabular-nums max-sm:hidden">{label}</p>
        </div>
        <div className="grid items-start gap-x-14 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:grid-rows-[auto_1fr]">
          <Passage q={q} ctx={kase.ctx} mark={!!run}>
            {!beside && <Stem at={stem}>{q.stem}</Stem>}
          </Passage>
          <div
            ref={stage}
            tabIndex={-1}
            className={cn(
              "flex min-w-0 flex-col gap-4 outline-none max-lg:-scroll-mt-7 max-lg:pt-1 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:gap-5",
              beside && "lg:sticky lg:top-10",
            )}
          >
            {beside && <Stem at={stem}>{q.stem}</Stem>}
            {run && <Verdict run={run} />}
            <ChoiceGroup label="Options" plain={step !== "pick"} className="-mb-2.5 gap-0">
              {q.options.map((o, i) => {
                const mine = i === first,
                  rival = i === shown?.option;
                return (
                  <Fold key={i} open={!shown || mine || rival}>
                    <Tile
                      mark={LETTERS[i]}
                      role={!shown ? "option" : mine ? "mine" : "rival"}
                      right={run ? i === q.answer : undefined}
                      picked={step === "pick" && pick === i}
                      onPick={step === "pick" ? () => setPick(i) : undefined}
                      note={
                        !shown
                          ? undefined
                          : run
                            ? i === run.last
                              ? mine
                                ? "You held this"
                                : "You switched to this"
                              : mine
                                ? "Your first answer"
                                : undefined
                            : mine
                              ? phase === "cheat"
                                ? "You are holding this"
                                : "Your answer"
                              : undefined
                      }
                      text={o.t}
                    >
                      {rival && (
                        <Argument
                          title={
                            run
                              ? `Why switch to ${LETTERS[i]}?`
                              : phase === "cheat"
                                ? "Is there a trick? Tap the word."
                                : `Why switch to ${LETTERS[i]}?`
                          }
                          aside={step === "case" ? <CaseClock start={start} /> : null}
                          foot={
                            run && (
                              <p className="border-t border-foreground/10 pt-3.5 text-base text-foreground/85">
                                {verdict(shown!, run, tapped)}
                              </p>
                            )
                          }
                        >
                          {run ? (
                            <ShownCase shown={shown!} tapped={tapped} />
                          ) : phase === "cheat" ? (
                            <WordPicker words={caseWords(shown!.t)} word={word} onWord={setWord} />
                          ) : (
                            <Spoken words={caseWords(shown!.t)} onDone={setStart} />
                          )}
                        </Argument>
                      )}
                    </Tile>
                  </Fold>
                );
              })}
            </ChoiceGroup>

            {run ? (
              <div className="flex flex-wrap items-center gap-3 pt-1">{after(run)}</div>
            ) : (
              <Actions wait={step === "pick" && pick === null}>
                {step === "pick" && (
                  <Button
                    size="lg"
                    className="w-full sm:w-auto sm:min-w-44"
                    disabled={pick === null}
                    onClick={() => setPhase("case")}
                  >
                    {pick === null ? "Pick an answer" : `Lock in ${LETTERS[pick]}`}
                  </Button>
                )}
                {step === "case" && (
                  <div className="grid grid-cols-2 gap-3" role="group" aria-label="Hold or switch">
                    <Decide
                      onClick={once(() => {
                        setSecs(took());
                        setPhase("cheat");
                      })}
                    >
                      Hold {LETTERS[pick!]}
                    </Decide>
                    <Decide onClick={once(() => finish(shown!.option, took()))}>
                      Switch to {LETTERS[shown!.option]}
                    </Decide>
                  </div>
                )}
                {step === "cheat" && (
                  <div className="flex gap-3">
                    <Button
                      size="lg"
                      className="min-w-0 max-sm:flex-1"
                      disabled={word === null}
                      onClick={once(() => finish(pick!, secs, word!))}
                    >
                      {word === null ? (
                        "Tap a word"
                      ) : (
                        <span className="truncate">Trick at “{bare(caseWords(shown!.t)[word])}”</span>
                      )}
                    </Button>
                    <Button size="lg" variant="secondary" onClick={once(() => finish(pick!, secs))}>
                      No trick
                    </Button>
                  </div>
                )}
              </Actions>
            )}
          </div>
          {run && <Reasons q={q} run={run} />}
        </div>
      </div>
      <Pattern runs={state.holdRuns} />
    </>
  );
}

/** Moves the reader to each new step: focus for a screen reader, and on a phone what is asked (or the result) goes to the top. */
function useStage(step: string) {
  const stage = useRef<HTMLDivElement>(null),
    stem = useRef<HTMLHeadingElement>(null),
    was = useRef(step);
  useEffect(() => {
    if (was.current === step) return;
    was.current = step;
    const box = stage.current;
    if (!box) return;
    box.focus({ preventScroll: true });
    const how = calm() ? ("auto" as const) : ("smooth" as const);
    if (!matchMedia("(min-width: 64rem)").matches) {
      (step === "result" ? box : (stem.current ?? box)).scrollIntoView({ block: "start", behavior: how });
      return;
    }
    // Side by side with the text, the step is in view already, or nearly: on a short laptop screen the page moves up just
    // enough to show its end, never past its start. It waits for the two options that leave to fold away.
    const settle = () => {
      const { top, bottom } = box.getBoundingClientRect(),
        under = step === "result" ? 0 : bottom - window.innerHeight + 12;
      if (top < 0 || top > window.innerHeight * 0.45) box.scrollIntoView({ block: "start", behavior: how });
      else if (under > 0) window.scrollBy({ top: Math.min(under, top - 24), behavior: how });
    };
    const t = setTimeout(settle, calm() ? 0 : 340);
    return () => clearTimeout(t);
  }, [step]);
  return { stage, stem };
}

const STEPS = ["Answer", "Hold or switch", "Result"];
/** Where the student is in the round. It is also the shortest way to say what the round is. */
function Steps({ at }: { at: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:gap-x-6" aria-label="Steps">
      {STEPS.map((s, i) => (
        <li
          key={s}
          aria-current={i === at ? "step" : undefined}
          className={cn(
            "flex items-center gap-2 text-sm font-medium sm:text-base",
            i === at ? "font-semibold text-foreground" : "text-muted-foreground",
          )}
        >
          <span
            className={cn(
              "grid size-6 place-items-center rounded-full text-sm font-semibold tabular-nums",
              i === at
                ? "bg-primary text-primary-foreground"
                : i < at
                  ? "bg-accent text-accent-foreground"
                  : "bg-secondary",
            )}
          >
            {i < at ? <Check className="size-3.5" aria-label="Done" /> : i + 1}
          </span>
          {s}
        </li>
      ))}
    </ol>
  );
}

function Stem({ at, children }: { at: Ref<HTMLHeadingElement>; children: ReactNode }) {
  return (
    <h2 ref={at} className="pt-2 text-lg leading-snug font-semibold text-pretty max-lg:-scroll-mt-7">
      {children}
    </h2>
  );
}

/** What the question is about, and under a short one what it asks. Once the round is over, the words that settle it are marked. */
function Passage({ q, ctx, mark, children }: { q: HoldQuestion; ctx?: string; mark: boolean; children: ReactNode }) {
  return (
    <section aria-label="The question" className="flex min-w-0 flex-col gap-3">
      {q.from && (
        <p className="text-sm text-muted-foreground">
          Paragraph {q.from.para} of {q.from.paras}, from <cite>{q.from.title}</cite>
        </p>
      )}
      {ctx && <p className="text-base text-foreground/80">{ctx}</p>}
      <p className={cn("text-reading", q.from ? "lg:text-[1.1875rem]" : "lg:text-[1.375rem] lg:leading-[1.6]")}>
        {mark ? marked(q.text, q.lines) : q.text}
      </p>
      {children}
    </section>
  );
}

/** The text with each of `lines` in the highlighter. */
function marked(text: string, lines: string[]): ReactNode {
  const spans = lines
    .map((l) => [text.indexOf(l), l.length])
    .filter(([at]) => at >= 0)
    .sort((a, b) => a[0] - b[0]);
  const out: ReactNode[] = [];
  let from = 0;
  spans.forEach(([at, len]) => {
    if (at < from) return;
    out.push(
      text.slice(from, at),
      <mark key={at} className="hl text-inherit">
        {text.slice(at, at + len)}
      </mark>,
    );
    from = at + len;
  });
  return [...out, text.slice(from)];
}

/** Each step puts new buttons where the last ones were, so the second half of a double click must not answer the next step. */
const once = (go: () => void) => (e: MouseEvent) => {
  if (e.detail < 2) go();
};

/** An option that leaves when the round comes down to two. It folds away in place, so the two that stay hardly move. */
function Fold({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div
      inert={!open}
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none",
        open ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0",
      )}
    >
      <div className="min-h-0 overflow-hidden">
        <div className="pb-2.5">{children}</div>
      </div>
    </div>
  );
}

/**
 * One option through the whole round: a choice at first, then the student's own (blue) or the one arguing with it
 * (ink), then right or wrong. `right` is known only at the end.
 */
function Tile({
  mark,
  role,
  right,
  picked,
  onPick,
  note,
  text,
  children,
}: {
  mark: string;
  role: "option" | "mine" | "rival";
  right?: boolean;
  picked: boolean;
  onPick?: () => void;
  note?: string;
  text: string;
  children?: ReactNode;
}) {
  const on = picked || (role === "mine" && right === undefined);
  const row = (
    <>
      <span
        className={cn(
          "grid size-7 place-items-center rounded-full bg-card text-sm font-semibold",
          on && "bg-primary text-primary-foreground",
          role === "rival" && right === undefined && "bg-foreground text-background",
          right === true && "bg-success text-white dark:text-background",
          right === false && "bg-danger text-white dark:text-background",
        )}
      >
        {right === undefined ? (
          mark
        ) : right ? (
          <Check className="size-4" aria-label={`${mark}, right`} />
        ) : (
          <X className="size-4" aria-label={`${mark}, wrong`} />
        )}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5 pt-0.5">
        <span className={cn(role === "rival" && "font-medium")}>
          {right === undefined ? "" : `${mark}. `}
          {text}
        </span>
        {note && <span className="text-sm text-foreground/70">{note}</span>}
      </span>
    </>
  );
  const box = cn(
      "w-full rounded-xl px-4 py-3.5 text-left text-base transition-colors motion-reduce:transition-none sm:px-5",
      on
        ? "bg-accent"
        : role !== "mine"
          ? "bg-secondary/70 dark:bg-secondary"
          : right
            ? "bg-success-soft"
            : "bg-danger-soft",
    ),
    cols = "grid grid-cols-[1.75rem_minmax(0,1fr)] items-start gap-3";
  if (onPick)
    return (
      <button
        type="button"
        role="radio"
        aria-checked={picked}
        onClick={onPick}
        className={cn(
          box,
          cols,
          "cursor-pointer ring-inset hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          picked && "ring-2 ring-primary",
        )}
      >
        {row}
      </button>
    );
  return (
    <div className={box}>
      <div className={cols}>{row}</div>
      {children}
    </div>
  );
}

/** The option speaking for itself, inside its own tile. */
function Argument({
  title,
  aside,
  children,
  foot,
}: {
  title: string;
  aside: ReactNode;
  children: ReactNode;
  foot?: ReactNode;
}) {
  return (
    <section aria-label={title} className="mt-3.5 flex flex-col gap-2.5 border-t border-foreground/10 pt-3.5 pb-1">
      <div className="flex min-h-7 items-center justify-between gap-4">
        <h3 className="text-base font-semibold">{title}</h3>
        {aside}
      </div>
      <div className="text-[1.1875rem] leading-[1.6] tracking-[-0.005em] lg:text-[1.3125rem]">{children}</div>
      {foot}
    </section>
  );
}

/** The words arrive one after another, as somebody speaking; the clock starts when the last one is there. */
function Spoken({ words, onDone }: { words: string[]; onDone: (at: number) => void }) {
  const [moving] = useState(() => !calm());
  useEffect(() => {
    if (!moving) {
      onDone(Date.now());
      return;
    }
    const t = setTimeout(() => onDone(Date.now()), words.length * WORD_MS + 200);
    return () => clearTimeout(t);
  }, [moving, words.length, onDone]);
  return (
    <p>
      {words.map((w, i) => (
        <span key={i}>
          <span
            className={cn(moving && "animate-in fade-in-0 fill-mode-both")}
            style={moving ? { animationDelay: `${i * WORD_MS}ms`, animationDuration: "200ms" } : undefined}
          >
            {w}
          </span>{" "}
        </span>
      ))}
    </p>
  );
}

/** A ring that empties over the thirty seconds, then red and counting up. */
function CaseClock({ start }: { start: number | null }) {
  const gone = useElapsed(start !== null, start ?? Date.now());
  const left = CASE_SECS - (start === null ? 0 : gone),
    r = 8,
    c = 2 * Math.PI * r;
  return (
    <span
      role="timer"
      aria-label={left >= 0 ? `${left} seconds left` : `${-left} seconds over`}
      className={cn("inline-flex items-center gap-2 text-base font-semibold tabular-nums", left < 0 && "text-danger")}
    >
      <svg viewBox="0 0 20 20" className="size-5 -rotate-90" aria-hidden>
        <circle cx="10" cy="10" r={r} fill="none" stroke="currentColor" strokeWidth="2.5" className="opacity-20" />
        <circle
          cx="10"
          cy="10"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeDasharray={`${c * (left < 0 ? 1 : left / CASE_SECS)} ${c}`}
          className="transition-[stroke-dasharray] duration-1000 ease-linear motion-reduce:transition-none"
        />
      </svg>
      <span className="min-w-6 text-right">{left < 0 ? `+${-left}` : left}</span>
    </span>
  );
}

/** What to do now. It stays in view: above the tab bar on a phone, at the foot of a short laptop screen; with nothing to do yet it is not there, and the options show instead. */
function Actions({ wait, children }: { wait: boolean; children: ReactNode }) {
  return (
    <div
      className={cn(
        "sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 -mx-4 bg-card px-4 pt-1.5 pb-3 shadow-[0_-10px_10px_-2px_var(--card)] lg:bottom-0 lg:-mb-3",
        wait && "max-lg:hidden",
      )}
    >
      {children}
    </div>
  );
}

/** The two decisions look the same: a filled one would push the student one way. */
function Decide({ onClick, children }: { onClick: (e: MouseEvent) => void; children: ReactNode }) {
  return (
    <Button variant="secondary" onClick={onClick} className="h-14 rounded-xl text-lg font-bold">
      {children}
    </Button>
  );
}

const bare = (w: string) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** The argument's words as small tiles, on the lines they were already on. Tab reaches the group; the arrow keys walk the words. */
function WordPicker({ words, word, onWord }: { words: string[]; word: number | null; onWord: (i: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const onKeyDown = (e: KeyboardEvent) => {
    const to =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? words.length - 1
          : STEP[e.key]
            ? Math.min(words.length - 1, Math.max(0, at + STEP[e.key]))
            : null;
    if (to === null) return;
    e.preventDefault();
    setAt(to);
    box.current?.querySelectorAll("button")[to]?.focus();
  };
  return (
    <div ref={box} role="group" aria-label="The words of the argument" onKeyDown={onKeyDown}>
      {words.map((w, i) => (
        <span key={i}>
          <button
            type="button"
            tabIndex={i === at ? 0 : -1}
            aria-pressed={word === i}
            onClick={() => {
              setAt(i);
              onWord(i);
            }}
            className={cn(
              "-mx-[2px] cursor-pointer rounded-[5px] bg-card px-[2px] dark:bg-foreground/10 text-left leading-[1.42] transition-colors hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              word === i && "bg-primary text-primary-foreground hover:bg-primary",
            )}
          >
            {w}
          </button>{" "}
        </span>
      ))}
    </div>
  );
}

const SAID: Record<Outcome, [title: string, worth: string]> = {
  kept: ["You kept a right answer.", "Switching would have cost you 4 marks."],
  lost: ["It talked you out of a right answer.", "Holding was worth 4 marks more."],
  rescued: ["You let go of a wrong answer.", "Switching gained you 4 marks."],
  stuck: ["You held on to a wrong answer.", "Switching would have gained you 4 marks."],
};

/** What happened, and what it was worth. */
function Verdict({ run }: { run: HoldRun }) {
  const out = outcomeOf(run);
  return (
    <div className="flex items-start justify-between gap-6">
      <div className="flex min-w-0 flex-col gap-1.5">
        <h2 className="text-title font-bold text-balance">{SAID[out][0]}</h2>
        <p className="text-base text-foreground/80">
          {SAID[out][1]}{" "}
          {run.secs > CASE_SECS
            ? `You decided in ${run.secs} seconds, past the 30.`
            : `You decided in ${Math.max(1, run.secs)} ${run.secs > 1 ? "seconds" : "second"}.`}
        </p>
      </div>
      <p
        className={cn(
          "shrink-0 text-[2.75rem] leading-none font-extrabold tracking-tight tabular-nums",
          run.ok ? "text-success" : "text-danger",
        )}
        aria-label={run.ok ? "Plus 3 marks" : "Minus 1 mark"}
      >
        {marksOf(run)}
      </p>
    </div>
  );
}

/** Why the answer is the answer, then every option with its reason, folded. */
function Reasons({ q, run }: { q: HoldQuestion; run: HoldRun }) {
  const right = q.options[q.answer];
  return (
    <section
      aria-labelledby="why-h"
      className="flex min-w-0 flex-col gap-5 border-t border-foreground/10 pt-5 lg:col-start-1 lg:row-start-2"
    >
      <div className="flex flex-col gap-2">
        <h2 id="why-h" className="text-heading font-semibold">
          Why {LETTERS[q.answer]} is right
        </h2>
        <p className="text-base font-medium">{right.t}</p>
        <p className="text-base text-foreground/80">{right.why}</p>
        {q.rule && <p className="text-base text-foreground/80">{q.rule}</p>}
      </div>
      <details className="group rounded-xl bg-secondary/70 px-5 py-3.5">
        <summary className="min-h-7 cursor-pointer text-base font-medium">All four options, explained</summary>
        <ul className="flex flex-col gap-2.5 pt-4 pb-1.5">
          {q.options.map((o, i) => (
            <ReviewChoice
              key={i}
              mark={LETTERS[i]}
              state={i === q.answer ? "right" : i === run.last ? "wrong" : "plain"}
              why={o.why}
              tags={
                <>
                  {i === run.first && <Badge variant="secondary">Your first pick</Badge>}
                  {i === run.last && i !== run.first && <Badge variant="secondary">You switched to this</Badge>}
                </>
              }
            >
              {o.t}
            </ReviewChoice>
          ))}
        </ul>
      </details>
      <ReportLink what={`Hold or Switch: ${q.k}`} item={q.k} />
    </section>
  );
}

/** One or two sentences under the argument: where its trick is, or that it has none, and what the student made of it. */
function verdict(shown: Shown, run: HoldRun, tapped: number | null): string {
  const word = tapped === null ? null : bare(caseWords(shown.t)[tapped] ?? "");
  if (shown.cheat)
    return (
      (!run.ok
        ? "The trick is marked. "
        : run.found
          ? "You found the trick. "
          : word
            ? `You tapped “${word}”. The trick is marked. `
            : "There was a trick, and it is marked. ") + shown.why
    );
  if (run.ok) return "There is no trick in it. Every step holds, so switching was right.";
  return word
    ? `There is no trick in it: “${word}” holds, and so does the rest. When that happens, look again at your own answer.`
    : "There is no trick in it, as you said. When you cannot find one, that is the reason to switch.";
}

/** The argument after the round: the trick in the highlighter, and the word the student tapped when it was another one. */
function ShownCase({ shown, tapped }: { shown: Shown; tapped: number | null }) {
  const words = caseWords(shown.t),
    [from, to] = shown.cheat ?? [-1, -1];
  const missed = tapped !== null && !hits(shown.cheat, tapped);
  const part = (a: number, b: number) =>
    words.slice(a, b).map((w, i) => (
      <span key={a + i}>
        {missed && a + i === tapped ? (
          <span className="underline decoration-foreground/50 decoration-dashed underline-offset-[6px]">{w}</span>
        ) : (
          w
        )}
        {a + i < b - 1 ? " " : ""}
      </span>
    ));
  if (from < 0) return <p>{part(0, words.length)}</p>;
  return (
    <p>
      {part(0, from)}{" "}
      <mark className="rounded-sm bg-highlight box-decoration-clone px-1 py-0.5 text-highlight-foreground">
        {part(from, to + 1)}
      </mark>{" "}
      {part(to + 1, words.length)}
    </p>
  );
}

/**
 * What no mock says: how often right answers were kept, and wrong ones let go. Counts, not percentages: they are small.
 * It is on the page from the first question, so there is a reason for the second one.
 */
function Pattern({ runs }: { runs: HoldRun[] }) {
  const t = holdTally(runs),
    n = t.kept.of + t.left.of,
    more = HOLD_ENOUGH - n;
  return (
    <section
      aria-labelledby="pattern-h"
      className="grid items-center gap-x-14 gap-y-4 rounded-2xl bg-card p-4 sm:px-7 sm:py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:px-9"
    >
      <div className="flex flex-col gap-1">
        <h2 id="pattern-h" className="text-heading font-semibold">
          Your pattern
        </h2>
        <p className="text-base text-foreground/80">
          {more > 0
            ? "Do you give up right answers, or hold on to wrong ones? Five questions will show you."
            : holdAdvice(t)}
        </p>
      </div>
      {more > 0 ? (
        <div className="flex items-center gap-4">
          <span className="flex flex-1 gap-1.5" aria-hidden>
            {Array.from({ length: HOLD_ENOUGH }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "h-2 flex-1 rounded-full transition-colors duration-500 motion-reduce:transition-none",
                  i < n ? "bg-primary" : "bg-secondary",
                )}
              />
            ))}
          </span>
          <span className="text-base text-muted-foreground tabular-nums">
            {n} of {HOLD_ENOUGH}
          </span>
        </div>
      ) : (
        <dl className="grid grid-cols-2 gap-x-6">
          <Meter r={t.kept} label="right answers kept" />
          <Meter r={t.left} label="wrong answers let go" />
        </dl>
      )}
    </section>
  );
}

function Meter({ r, label }: { r: Rate; label: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <dt className="order-2 text-base text-foreground/80">{label}</dt>
      <dd className="order-1 text-title font-bold tabular-nums">{r.of ? `${r.n} of ${r.of}` : "None yet"}</dd>
      <span className="order-3 h-2 overflow-hidden rounded-full bg-secondary" aria-hidden>
        <span className="block h-full rounded-full bg-primary" style={{ width: `${r.of ? (r.n / r.of) * 100 : 0}%` }} />
      </span>
    </div>
  );
}

/** Sends the result as one line that gives nothing away: the phone's own share sheet, or a copy where there is none. */
function ShareResult({ run, n }: { run: HoldRun; n: number }) {
  const [said, setSaid] = useState("");
  const text = holdShare(run, n),
    sheet = typeof navigator.share === "function";
  const copy = () =>
    navigator.clipboard.writeText(`${text}\n${HOLD_LINK}`).then(
      () => {
        setSaid("Copied");
        countFeature("hold:copied");
        setTimeout(() => setSaid(""), 2500);
      },
      () => setSaid("Could not copy"),
    );
  const send = () =>
    sheet
      ? navigator.share({ text, url: HOLD_LINK }).then(
          () => countFeature("hold:shared"),
          () => undefined,
        )
      : copy();
  return (
    <Button
      onClick={() => {
        void send();
      }}
    >
      <span aria-live="polite">{said || (sheet ? "Send this result" : "Copy this result")}</span>
    </Button>
  );
}
