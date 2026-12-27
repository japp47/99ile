import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const STEP: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

/**
 * Choices of which one holds, such as the options of a question; each child has the role "radio". Like native radio
 * buttons: Tab lands on the picked one (or the first), and the arrow keys move to the next one and pick it.
 */
export function ChoiceGroup({
  label,
  className,
  plain,
  arrowsOnlyMove,
  children,
}: {
  label: string;
  className?: string;
  /** Nothing left to choose: the options stay, no longer as radio buttons. */
  plain?: boolean;
  /** For a choice that takes effect at once: the arrows move, and Enter or Space picks. */
  arrowsOnlyMove?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const radios = () => [...(ref.current?.querySelectorAll<HTMLElement>('[role="radio"]') ?? [])];
  useEffect(() => {
    const r = radios();
    const on = Math.max(
      0,
      r.findIndex((x) => x.getAttribute("aria-checked") === "true"),
    );
    r.forEach((x, i) => {
      x.tabIndex = i === on ? 0 : -1;
    });
  });
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = STEP[e.key];
    const r = radios(),
      i = r.indexOf(document.activeElement as HTMLElement);
    if (!step || i < 0) return;
    e.preventDefault();
    const next = r[(i + step + r.length) % r.length];
    next.focus();
    if (!arrowsOnlyMove) next.click();
  };
  return (
    <div
      ref={ref}
      role={plain ? "group" : "radiogroup"}
      aria-label={label}
      className={cn("flex flex-col gap-2.5", className)}
      onKeyDown={onKeyDown}
    >
      {children}
    </div>
  );
}
