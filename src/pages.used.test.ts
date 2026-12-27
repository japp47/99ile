// @vitest-environment happy-dom
import { describe } from "vitest";
import { CONTENT } from "./practice/full";
import { opens, PAGES } from "./test/pages";
import { usedStudent } from "./test/student";

const { rcSets, lrSets, lrDrills } = CONTENT;
/** Pages that only a student who has practised can reach. */
const MORE = [
  `/practice/rc/${rcSets[0].id}?review=rc0`,
  `/practice/lr/${lrSets[0].id}`,
  `/practice/lr/${lrSets[0].id}?review=lr1`,
  "/practice/va?review=va1",
  "/practice/cr?review=cr1",
  "/practice/sectional/sec1",
  "/progress/mock-review?sectional=sec1",
  "/progress#report",
  ...(lrDrills ? [`/practice/replay/${lrDrills.replay[0].id}`] : []),
];

describe("every page opens for a student with practice behind them", () => opens([...PAGES, ...MORE], usedStudent()));
