// The arithmetic of CAT's on-screen calculator (F90): each key takes one state to the next, with nothing to draw.
// components/CatCalculator.tsx is the calculator itself.

type Op = "+" | "−" | "×" | "÷";
export interface Calc {
  show: string;
  acc: number | null;
  op: Op | null;
  fresh: boolean;
  mem: number;
  line: string;
}
export const START: Calc = { show: "0", acc: null, op: null, fresh: true, mem: 0, line: "" };

/** Twelve significant digits, so 0.1 + 0.2 shows 0.3. */
const tidy = (x: number) => Number(x.toPrecision(12));
const fmt = (x: number) => (Number.isFinite(x) ? String(tidy(x)) : "Error");
const apply = (a: number, op: Op, b: number) => (op === "+" ? a + b : op === "−" ? a - b : op === "×" ? a * b : a / b);

export type Key = string;

/** One key press: the next state, and the calculation it finished, if any. */
export function press(c: Calc, k: Key): [Calc, string | null] {
  const cur = Number(c.show);
  const error = (msg: string): [Calc, null] => [{ ...START, mem: c.mem, show: msg }, null];
  if (/^\d$/.test(k)) {
    if (c.fresh || c.show === "0" || !/^-?[\d.]+$/.test(c.show)) return [{ ...c, show: k, fresh: false }, null];
    return c.show.replace(/[-.]/g, "").length >= 14 ? [c, null] : [{ ...c, show: c.show + k }, null];
  }
  if (k === ".")
    return c.fresh || !/^-?[\d.]+$/.test(c.show)
      ? [{ ...c, show: "0.", fresh: false }, null]
      : c.show.includes(".")
        ? [c, null]
        : [{ ...c, show: c.show + "." }, null];
  if (!Number.isFinite(cur) && !["C", "CE", "MC"].includes(k)) return [c, null];
  if (k === "+" || k === "−" || k === "×" || k === "÷") {
    if (c.acc !== null && c.op && !c.fresh) {
      if (c.op === "÷" && cur === 0) return error("Cannot divide by zero");
      const r = tidy(apply(c.acc, c.op, cur));
      return [
        { ...c, acc: r, op: k, show: fmt(r), fresh: true, line: `${fmt(r)} ${k}` },
        `${fmt(c.acc)} ${c.op} ${fmt(cur)} = ${fmt(r)}`,
      ];
    }
    return [{ ...c, acc: cur, op: k, fresh: true, line: `${fmt(cur)} ${k}` }, null];
  }
  if (k === "=") {
    if (c.acc === null || !c.op) return [c, null];
    if (c.op === "÷" && cur === 0) return error("Cannot divide by zero");
    const r = tidy(apply(c.acc, c.op, cur));
    return [
      { ...c, acc: null, op: null, show: fmt(r), fresh: true, line: "" },
      `${fmt(c.acc)} ${c.op} ${fmt(cur)} = ${fmt(r)}`,
    ];
  }
  if (k === "√") {
    if (cur < 0) return error("Invalid input");
    const r = tidy(Math.sqrt(cur));
    return [{ ...c, show: fmt(r), fresh: true }, `√${fmt(cur)} = ${fmt(r)}`];
  }
  if (k === "1/x") {
    if (cur === 0) return error("Cannot divide by zero");
    const r = tidy(1 / cur);
    return [{ ...c, show: fmt(r), fresh: true }, `1/${fmt(cur)} = ${fmt(r)}`];
  }
  if (k === "%") {
    // With + or −, a percentage of the first number (200 + 10% is 200 + 20); otherwise a hundredth.
    const r = tidy(c.acc !== null && (c.op === "+" || c.op === "−") ? (c.acc * cur) / 100 : cur / 100);
    return [{ ...c, show: fmt(r), fresh: false }, null];
  }
  if (k === "±") return [{ ...c, show: fmt(-cur) }, null];
  if (k === "⌫")
    return c.fresh
      ? [c, null]
      : [{ ...c, show: c.show.length > 1 && c.show !== "-0" ? c.show.slice(0, -1).replace(/^-$/, "0") : "0" }, null];
  if (k === "C") return [{ ...START, mem: c.mem }, null];
  if (k === "CE") return [{ ...c, show: "0", fresh: true }, null];
  if (k === "MC") return [{ ...c, mem: 0 }, null];
  if (k === "MR") return [{ ...c, show: fmt(c.mem), fresh: true }, null];
  if (k === "MS") return [{ ...c, mem: cur, fresh: true }, null];
  if (k === "M+") return [{ ...c, mem: tidy(c.mem + cur), fresh: true }, null];
  if (k === "M−") return [{ ...c, mem: tidy(c.mem - cur), fresh: true }, null];
  return [c, null];
}

/** Runs a sequence of keys from a clear calculator: for tests. */
export function run(keys: Key[]): { show: string; log: string[] } {
  let c = START;
  const log: string[] = [];
  for (const k of keys) {
    const [n, l] = press(c, k);
    c = n;
    if (l) log.push(l);
  }
  return { show: c.show, log };
}
