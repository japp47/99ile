import { lazy, useLayoutEffect, useRef, useState } from "react";
import SyncPrompt from "../components/SyncPrompt";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { daysLeft } from "../components/Countdown";
import { ArrowLink, LinkButton, Page, Section, TextLink } from "../components/kit";
import { CAT_PATTERN, CHECKED_ON, phaseIn, phaseLabel } from "../data/exam";
import { useRoad } from "../lib/useRoad";
import { todayIso } from "../lib/date";
import { calm, loadGsap } from "../lib/motion";
import { YearSwitch } from "../components/YearSwitch";
import { useStore } from "../lib/store";
import { STARTER } from "../practice/starter";
import { activityDays, hasOwnPlan } from "../practice/streak";
import { opensIn, SECTION_BY_ID, SECTIONS } from "../sections";
import { curveColumns, Z99 } from "./home/curve";
import { Head } from "./home/Head";
import Optional from "@/components/Optional";

// The 3D field brings three.js, and everything below the hero loads after it: neither is in the first download (D41, D42).
const PercentileField = lazy(() => import("./home/PercentileField"));
const Road = lazy(() => import("./home/Road").then((m) => ({ default: m.Road })));
const TodayLine = lazy(() => import("./home/TodayLine").then((m) => ({ default: m.TodayLine })));
const Showcase = lazy(() => import("./home/More").then((m) => ({ default: m.Showcase })));
const Numbers = lazy(() => import("./home/More").then((m) => ({ default: m.Numbers })));
const Statement = lazy(() => import("./home/More").then((m) => ({ default: m.Statement })));
const Closing = lazy(() => import("./home/More").then((m) => ({ default: m.Closing })));
const ExtensionBand = lazy(() => import("./home/More").then((m) => ({ default: m.ExtensionBand })));
// The updates list sits far down the page: it loads with the rest of it, not in the first download (F97).
const LatestUpdates = lazy(() => import("./home/More").then((m) => ({ default: m.LatestUpdates })));

/** Data Saver, 2G or no WebGL: the flat drawing of the curve stays and three.js is never fetched. */
function canDraw3d(): boolean {
  const net = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (net?.saveData || /2g/.test(net?.effectiveType ?? "")) return false;
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

/** The curve as flat dots: what the hero shows before the 3D field arrives, and instead of it when that cannot load. */
function CurveDrawing({ className }: { className?: string }) {
  const cols = curveColumns(41, 15);
  return (
    <svg viewBox="0 0 410 170" preserveAspectRatio="xMidYMax meet" className={className} aria-hidden>
      {cols.flatMap(({ z, n }, c) =>
        Array.from({ length: n }, (_, r) => (
          <circle
            key={`${c}-${r}`}
            cx={c * 10 + 5}
            cy={165 - r * 10}
            r={3.4}
            fill={z >= Z99 ? "var(--highlight)" : "var(--primary)"}
            fillOpacity={z >= Z99 ? 1 : 0.42}
          />
        )),
      )}
    </svg>
  );
}

/** Days left and the phase, in one line under the hero's button. The full road is its own section below. */
function StatusLine() {
  const road = useRoad();
  const left = Math.max(daysLeft(road), 0);
  const ph = phaseIn(road, todayIso());
  return (
    <p className="flex items-start gap-2.5 text-base text-muted-foreground">
      <span className="mt-[0.55em] size-2 shrink-0 rounded-full bg-success" aria-hidden />
      <span className="flex flex-wrap gap-x-4">
        <span>
          <b className="font-semibold text-foreground tabular-nums">{left} days</b> to <YearSwitch />
        </span>
        {ph.kind === "phase" && <span>{phaseLabel(road, ph.phase)}</span>}
      </span>
    </p>
  );
}

function Hero({ isNew }: { isNew: boolean }) {
  const road = useRoad();
  // A first visit is offered the one-minute setup (F82, D116) until it is used or put aside.
  const offerSetup = !useStore().state.about.setup;
  // A new year rolls into the line under the headline, so the switch is seen to land (D93); nothing moves on arrival or when calm.
  const year = useRef<HTMLSpanElement>(null),
    shown = useRef(road.name);
  useLayoutEffect(() => {
    if (shown.current === road.name) return;
    shown.current = road.name;
    const el = year.current;
    if (el && !calm())
      loadGsap().then(
        (g) =>
          g.fromTo(
            el,
            { yPercent: 55, opacity: 0 },
            { yPercent: 0, opacity: 1, duration: 0.6, ease: "power3.out", clearProps: "transform,opacity" },
          ),
        () => {},
      );
  }, [road.name]);
  const box = useRef<HTMLElement>(null);
  const [want3d] = useState(canDraw3d);
  const [live, setLive] = useState(false);
  const [still] = useState(calm);
  const [fine] = useState(() => matchMedia("(pointer: fine)").matches);
  return (
    // On a phone the hero is one screen (between the top bar and the tab bar): the words take what they need and the
    // field takes the rest, so it is never cut by the tab bar; at a large text size it sits whole below the words.
    // On a wide screen the headline runs across the top in two lines and the hill rises beside it, so the sky is not empty.
    // The band behind reaches both edges of the window at any width: a spread shadow clipped to the hero's own height,
    // which (unlike a 100vw box) never makes the page scroll sideways.
    <>
      <header
        ref={box}
        className="relative isolate -mt-6 flex flex-col gap-5 bg-sky pt-6 shadow-[0_0_0_100vmax_var(--sky)] [clip-path:inset(0_-100vmax)] max-sm:min-h-[calc(100svh-7.5rem-env(safe-area-inset-bottom))] lg:-mt-8 lg:grid lg:min-h-[min(calc(100svh-7rem),52rem)] lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:grid-rows-[auto_1fr_auto] lg:gap-x-6 lg:gap-y-8 lg:pt-10 lg:pb-7"
      >
        {/* The moment every CAT student knows, and the one this site is built for (26 Dec 2026). It used to say "Prepare for
            CAT 2027, one day at a time", which any coaching site could say. The first tile below lets them try it. */}
        <h1 className="relative z-10 max-w-[10ch] text-[clamp(3rem,1rem+5.6vw,7.25rem)] leading-[0.92] font-extrabold tracking-[-0.055em] sm:max-w-none lg:pointer-events-none lg:col-span-2 lg:col-start-1 lg:row-start-1 lg:w-fit lg:text-[clamp(4.5rem,min(9.4vw,17.5svh),9rem)]">
          Stuck between <br className="max-sm:hidden" />
          two options?
        </h1>
        <div className="relative z-10 flex min-w-0 flex-col gap-5 lg:col-start-1 lg:row-start-2 lg:gap-8 lg:self-center">
          {/* The exam's name stays in one piece as the line wraps. */}
          <p className="max-w-[44ch] text-lg leading-relaxed text-foreground/80 xl:text-xl xl:leading-relaxed">
            Free{" "}
            <span ref={year} className="inline-block">
              {road.name.replace(/ /g, "\u00a0")}
            </span>{" "}
            practice that has you prove the option you keep, and tells you why each of the others is wrong. With a plan
            that fits your day, and no sign-up.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {isNew ? (
              <>
                <LinkButton to={offerSetup ? "/setup" : "/today"} size="lg" className="min-w-40 xl:min-w-44">
                  {offerSetup ? "Make my plan" : "Open today’s plan"}
                </LinkButton>
                <ArrowLink to={STARTER}>Try a passage first</ArrowLink>
              </>
            ) : (
              <>
                <LinkButton to="/today" size="lg" className="min-w-40 xl:min-w-48">
                  Open today’s plan
                </LinkButton>
                <ArrowLink to="/practice">Practice</ArrowLink>
              </>
            )}
          </div>
          <StatusLine />
        </div>
        {/* On a wide screen the hill rises behind the headline's second line, and its legend is the hero's last row. */}
        <figure className="flex min-w-0 flex-1 flex-col lg:contents">
          <div className="relative min-h-[9rem] w-full flex-1 max-sm:max-h-[24rem] sm:max-lg:h-[26rem] sm:max-lg:flex-none sm:max-lg:pb-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:-mr-[var(--gutter)] lg:-ml-[14%] lg:w-auto">
            <CurveDrawing
              className={cn(
                "absolute inset-x-0 bottom-[4%] h-[70%] w-full lg:w-[calc(100%-var(--gutter))] transition-opacity duration-700 motion-reduce:transition-none",
                live && "opacity-0",
              )}
            />
            {want3d && (
              <Optional>
                <PercentileField track={box} onReady={() => setLive(true)} onFail={() => setLive(false)} />
              </Optional>
            )}
          </div>
          {/* On a phone the legend follows the hero, below the first screen. */}
          <FieldCaption
            live={live}
            still={still}
            fine={fine}
            className="hidden lg:col-span-2 lg:col-start-1 lg:row-start-3 lg:flex lg:max-w-none lg:flex-row lg:flex-wrap lg:justify-between lg:gap-x-10"
          />
        </figure>
      </header>
      <FieldCaption live={live} still={still} fine={fine} className="-mt-16 lg:hidden" plain />
    </>
  );
}

/** A legend in the picture's own colours, left-aligned where the dots begin, then what the student can do with it. */
function FieldCaption({
  live,
  still,
  fine,
  className,
  plain,
}: {
  live: boolean;
  still: boolean;
  fine: boolean;
  className?: string;
  plain?: boolean;
}) {
  // Outside the figure (the phone's copy) it is a plain block: a figcaption belongs inside its figure.
  const Tag = plain ? "div" : "figcaption";
  return (
    <Tag className={cn("flex max-w-[80ch] flex-col gap-1.5 text-sm text-muted-foreground", className)}>
      <span className="flex flex-wrap gap-x-5 gap-y-1">
        <span className="inline-flex items-center gap-2">
          <i className="size-2.5 rounded-full bg-primary/45" aria-hidden />
          Each dot, a group of CAT takers
        </span>
        <span className="inline-flex items-center gap-2">
          <i className="size-2.5 rounded-full bg-highlight" aria-hidden />
          The 99th percentile, one in a hundred
        </span>
        {live && (
          <span className="inline-flex items-center gap-2">
            <i className="size-2.5 rounded-full bg-primary" aria-hidden />A climb to the top, as an illustration
          </span>
        )}
      </span>
      {/* The blue dot is never the visitor's percentile (D51); their estimate comes from a logged mock, on Progress. */}
      <span>
        {live && !still && <>Scroll to climb.{fine && " Drag to turn the hill; click to send a ripple."} </>}Your own
        estimate appears in <TextLink to="/progress?tab=mocks">Progress</TextLink> once you log a mock score.
      </span>
    </Tag>
  );
}

const STATUS_LABEL = {
  live: ["Ready", "highlight"],
  open: ["Open", "success"],
  soon: ["Coming soon", "secondary"],
} as const;

/** The three sections as wide rows: the name large, what it covers, and where it stands. */
function SectionOverview() {
  // The month Quant opens is read from its own liveSince, so this line cannot outlive it (it said "in January"
  // whatever the date, and would have been wrong from 1 January).
  const quant = SECTION_BY_ID.quant;
  return (
    <section aria-labelledby="secs-h" className="flex flex-col gap-10">
      <Head
        id="secs-h"
        lead="Three sections, one plan."
        rest={`VARC and DILR are in the timetable, with practice for both. Quant opens ${opensIn(quant, todayIso())}.`}
      />
      <ul className="flex flex-col gap-px overflow-hidden rounded-xl bg-background">
        {SECTIONS.map((sec) => {
          const [label, variant] = STATUS_LABEL[sec.status];
          return (
            <li
              key={sec.id}
              className="grid gap-x-10 gap-y-4 bg-card px-6 py-6 sm:px-8 lg:grid-cols-[13rem_minmax(0,1fr)_auto] lg:items-center"
            >
              <div className="flex flex-col gap-1">
                <h3 className="text-[clamp(2rem,1.6rem+1.2vw,2.75rem)] leading-none font-bold tracking-[-0.03em]">
                  {sec.short}
                </h3>
                <p className="text-sm text-muted-foreground">{sec.name}</p>
              </div>
              <div className="flex flex-col gap-3">
                <p className="measure text-base text-foreground/80">{sec.tagline}</p>
                <ul className="flex flex-wrap gap-2" aria-label={`${sec.short} practice types`}>
                  {sec.practiceTypes.slice(0, 4).map((type) => (
                    <li key={type} className="rounded-full bg-background px-2.5 py-1 text-sm text-muted-foreground">
                      {type}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex items-center gap-4 lg:flex-col lg:items-end">
                <Badge variant={variant}>{label}</Badge>
                <ArrowLink to={`/${sec.id}`}>
                  {sec.status === "soon" ? `See the ${sec.short} roadmap` : `Open ${sec.short}`}
                </ArrowLink>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function Home() {
  const road = useRoad();
  const { state } = useStore();
  const isNew = activityDays(state).size === 0;
  // A student who answered the one-minute setup has asked for a plan of their own, so their day belongs under the
  // hero even before they have ticked anything: it used to sit at the foot of the page until they did. The landing
  // bar shows its Today link on the same test (practice/streak.ts).
  const todayFirst = hasOwnPlan(state);
  const total = CAT_PATTERN.reduce((a, s) => ({ q: a.q + s.questions, m: a.m + s.minutes }), { q: 0, m: 0 });
  const today = (
    <Optional loading={<div className="min-h-[32rem]" />}>
      <TodayLine />
    </Optional>
  );
  const year = (
    <Optional loading={<div className="min-h-[28rem]" />}>
      <Road />
    </Optional>
  );
  const show = (
    <Optional loading={<div className="min-h-[48rem]" />}>
      <Showcase />
    </Optional>
  );

  return (
    <Page className="max-w-[1440px] gap-24 lg:gap-36">
      <Hero isNew={isNew} />
      {/* A new visitor sees the headline's promise kept next, then the year ahead; the sync offer waits until after that.
          A student with a plan sees their day first. */}
      {todayFirst ? (
        <>
          <SyncPrompt />
          {today}
          {year}
          {show}
        </>
      ) : (
        <>
          {show}
          <SyncPrompt />
          {year}
        </>
      )}
      <Optional loading={<div className="min-h-[20rem]" />}>
        <Numbers />
      </Optional>
      <SectionOverview />
      <Optional>
        <ExtensionBand />
      </Optional>
      {!todayFirst && today}

      <div className="grid gap-14 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-16">
        <Optional loading={<div className="min-h-[24rem]" />}>
          <LatestUpdates />
        </Optional>
        <Section title="The exam" action={<ArrowLink to="/exams">Pattern and marking</ArrowLink>}>
          <div className="flex flex-col gap-1 rounded-lg bg-card p-2">
            {CAT_PATTERN.map((s) => (
              <div
                key={s.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 rounded-md px-3 py-2.5 sm:grid-cols-[4.5rem_minmax(0,1fr)_auto]"
              >
                <b className="text-base font-semibold">{s.id.toUpperCase()}</b>
                <span className="hidden text-base text-muted-foreground sm:block">{s.name}</span>
                <span className="text-base font-medium whitespace-nowrap tabular-nums">
                  {s.questions} Qs in {s.minutes} min
                </span>
              </div>
            ))}
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 rounded-md bg-muted px-3 py-2.5 sm:grid-cols-[4.5rem_minmax(0,1fr)_auto]">
              <b className="text-base font-semibold">Total</b>
              <span className="hidden text-sm text-muted-foreground sm:block">
                +3 right, −1 wrong MCQ, no penalty on TITA.
              </span>
              <span className="text-base font-semibold whitespace-nowrap tabular-nums">
                {total.q} Qs in {total.m} min
              </span>
            </div>
          </div>
          <p className="text-sm text-muted-foreground sm:hidden">
            +3 for a right answer, −1 for a wrong MCQ, no penalty on TITA.
          </p>
        </Section>
      </div>

      <Optional loading={<div className="min-h-[30rem]" />}>
        <Statement />
      </Optional>
      <p className="-mt-12 w-full max-w-none text-sm leading-relaxed text-muted-foreground lg:-mt-24">
        Resources checked on {CHECKED_ON}.{" "}
        {road.exam.confirmed ? "" : `The ${road.name} date is an estimate until the conducting IIM announces it. `}Score
        benchmarks come from coaching institutes. Not affiliated with the IIMs or any coaching institute. Avoid pirated
        book PDFs; the papers and free mocks listed here are legitimately free.
      </p>
      <Optional loading={<div className="min-h-[40rem]" />}>
        <Closing
          to={isNew && !state.about.setup ? "/setup" : "/today"}
          label={isNew && !state.about.setup ? "Make my plan" : "Open today’s plan"}
        />
      </Optional>
    </Page>
  );
}
