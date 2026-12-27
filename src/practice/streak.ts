import { addDays } from "../lib/date";
import type { AppState } from "../lib/state";

export const SHIELDS_PER_MONTH = 2;

/** Days on which the student did anything: ticked a block, logged a set, or Practiced in the app. */
export function activityDays(st: AppState): Set<string> {
  const s = new Set<string>();
  Object.entries(st.days).forEach(([d, r]) => {
    if (r.done && Object.values(r.done).some((m) => m > 0)) s.add(d);
  });
  [
    st.practice,
    st.mocks,
    st.errors,
    st.rcAttempts,
    st.vaAttempts,
    st.crAttempts,
    st.lrAttempts,
    st.lrDrills,
    st.speedRuns,
    st.holdRuns,
    st.sectionals,
    st.summaries,
    st.mockReviews,
  ].forEach((list) => list.forEach((x) => x.d && s.add(x.d)));
  st.redo.forEach((r) => r.last && s.add(r.last));
  return s;
}

/**
 * Whether the student has a plan of their own: they have studied, or they answered the one-minute setup (F82). It
 * decides what only makes sense once there is something personal to show, so the home page puts Today under the hero
 * and the landing bar carries a Today link. Skipping the setup leaves the standard plan, which is not the same as
 * asking for one, so it does not count.
 */
export function hasOwnPlan(st: AppState): boolean {
  return activityDays(st).size > 0 || (!!st.about.setup && !st.about.setup.skipped);
}

/** Fewer active days than this, and the menus and the practice pages show only what a first week needs. */
export const SETTLED_DAYS = 3;
export const isNewcomer = (st: AppState): boolean => activityDays(st).size < SETTLED_DAYS;

/**
 * Whether a tracking page has anything of the student's in it yet (26 Dec 2026). A new student met about thirty links,
 * half of them to empty pages; one of these joins the menu's Track list when it has something to show, and waits under
 * More until then. Nothing is ever hidden for good, and search finds every page on day one.
 */
export function hasSomething(st: AppState, page: string): boolean {
  switch (page) {
    case "/practice/redo":
      return st.redo.length > 0;
    case "/errors":
      return st.errors.length > 0;
    case "/words":
      return st.vocab.length > 0;
    case "/journal":
      return st.summaries.length > 0;
    case "/history":
      return activityDays(st).size > 0;
    case "/review":
      return !isNewcomer(st);
    default:
      return true;
  }
}

export interface Streak {
  days: number;
  activeToday: boolean;
  shieldsLeft: number;
  shielded: string[];
}

/**
 * Consecutive active days ending today (or yesterday, while today is still open).
 * A missed day is covered by a shield if that month has one left. Shields are only
 * spent when they actually join two active stretches.
 */
export function computeStreak(active: Set<string>, today: string, perMonth = SHIELDS_PER_MONTH): Streak {
  const activeToday = active.has(today);
  const first = [...active].sort()[0];
  const used: Record<string, number> = {};
  const shielded: string[] = [];
  let days = 0,
    pending: string[] = [];
  let d = activeToday ? today : addDays(today, -1);
  for (let i = 0; first && d >= first && i < 2000; i++) {
    if (active.has(d)) {
      days++;
      pending.forEach((p) => {
        used[p.slice(0, 7)] = (used[p.slice(0, 7)] || 0) + 1;
        shielded.push(p);
      });
      pending = [];
    } else {
      const m = d.slice(0, 7);
      const taken = (used[m] || 0) + pending.filter((p) => p.slice(0, 7) === m).length;
      if (taken >= perMonth) break;
      pending.push(d);
    }
    d = addDays(d, -1);
  }
  return { days, activeToday, shieldsLeft: perMonth - (used[today.slice(0, 7)] || 0), shielded };
}
