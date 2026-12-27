/** A code to type on another device: read out letter by letter, and selected whole with one click. */
export const CodeText = ({ code, what }: { code: string; what: string }) => (
  <p className="text-2xl font-semibold tracking-wider break-all tabular-nums">
    <span className="sr-only select-none">
      {what} {code.split("").join(" ")}
    </span>
    <span className="select-all" aria-hidden>
      {code}
    </span>
  </p>
);
