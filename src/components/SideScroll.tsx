import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A table or drawing that keeps its size and scrolls sideways in a narrow place. While it does, the keyboard can reach
 * it (the arrow keys then move it), and with `hint` a line under it says so, so nobody misses the last columns.
 */
export function SideScroll({
  label,
  hint,
  className,
  children,
}: {
  /** What is inside, for a screen reader: "Marks by year". */
  label: string;
  /** What the line under it calls it: "table", "chart". */
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setScrolls(el.scrollWidth > el.clientWidth + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <>
      <div
        ref={ref}
        {...(scrolls && { role: "region", "aria-label": `${label}, scrolls sideways`, tabIndex: 0 })}
        className={cn(
          "overflow-x-auto focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          className,
        )}
      >
        {children}
      </div>
      {hint && scrolls && <p className="text-sm text-muted-foreground">Scroll the {hint} sideways to see all of it.</p>}
    </>
  );
}
