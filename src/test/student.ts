import { addDays, todayIso } from "../lib/date";
import { blankState, type AppState } from "../lib/state";
import { CONTENT } from "../practice/full";
import { recordLr } from "../practice/lrattempt";
import { recordCr, recordRc, recordVa } from "../practice/record";
import { buildPaper, newDraft, recordSectional } from "../practice/sectional";
import { buildItem } from "../practice/va/build";
import { VA_PARAS } from "../practice/va/paragraphs";

/**
 * A student with something of everything behind them, made with the site's own recorders, for tests that need more than
 * a blank save. The ids are fixed, so a test can open the page of one attempt.
 */
export function usedStudent(today = todayIso()): AppState {
  const st = blankState();
  const now = Date.now();
  const lr = CONTENT.lrSets[0],
    cr = CONTENT.crItems.slice(0, 4);
  st.about.setup = { at: today };
  for (let back = 6; back >= 0; back--) {
    const d = addDays(today, -back);
    // One right, one wrong, one skipped, and so on.
    recordRc(
      st,
      `rc${back}`,
      CONTENT.rcSets[back],
      CONTENT.rcSets[back].questions.map((q, i) => [q.answer, (q.answer + 1) % 4, null, q.answer][i % 4]),
      480,
      200,
      "library",
      d,
      [1],
    );
  }
  const va = VA_PARAS.slice(0, 3).map((p) => buildItem("ps", p));
  recordVa(st, "va1", va, [va[0].answer, "", "9"], 300, "custom", today);
  recordCr(st, "cr1", cr, [cr[0].answer, null, (cr[2].answer + 1) % 4, cr[3].answer], 240, today);
  recordLr(
    st,
    "lr1",
    lr,
    lr.questions.map(() => null),
    900,
    today,
    [],
    now,
  );
  const qs = buildPaper(st, "smoke");
  const blank = newDraft("sec1", qs, now);
  recordSectional(st, "sec1", qs, blank.a, blank.t, 2400, today, CONTENT, now);
  st.vocab.push({ id: "w1", w: "sanguine", m: "hopeful", s: "She was sanguine about it.", b: 1, due: today });
  st.days[today] = { done: { "varc:read": 45 }, spent: {} };
  st.settings.varc.wd = 60;
  return st;
}
