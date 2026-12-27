/** "1, 2 and 3", as it is said: never a bare list. */
export const andList = (xs: readonly (string | number)[]): string =>
  xs.length < 2 ? String(xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
