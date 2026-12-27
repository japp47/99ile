/**
 * The question the home page lets a visitor try (26 Dec 2026): one real question from the marshmallow passage, with the
 * two sentences that settle it, two of its options and the reason the wrong one is wrong. Copied rather than loaded, so the page does not
 * fetch a file of passages for it; prove.test.ts checks every word against content/rc.
 */
export const PROVE = {
  set: "psy-marshmallow",
  title: "What the marshmallow test measured",
  before: "The researchers inferred that the decision to wait is in part a judgement about the environment.",
  line: "For a child whose experience has taught that promises are often broken, taking the sweet at once is not a failure of willpower but a rational wager.",
  stem: "The 2013 experiment implies that a child who eats the marshmallow at once may be:",
  options: [
    {
      t: "lacking the capacity for self-control that other children possess.",
      trap: "Distorts the passage",
      why: "The experiment's point is that this is not a failure of willpower.",
    },
    { t: "acting sensibly, given experience that promises are often broken." },
  ] as { t: string; trap?: string; why?: string }[],
};
