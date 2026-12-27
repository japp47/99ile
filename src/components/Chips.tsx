import type { ReactNode } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

interface Props<T extends string> {
  /** What the choice is about, for a screen reader; or the id of the heading that already says it. */
  label?: string;
  labelledBy?: string;
  value: T | "";
  onChange: (v: T) => void;
  options: readonly (readonly [T, ReactNode])[];
  /** Pressing the chosen chip takes the choice back, and `onChange` gets "". */
  optional?: boolean;
  className?: string;
  itemClassName?: string;
}

/** Chips for one choice, each at least 44px tall. Pressing the chosen one again keeps it, unless it is `optional`. */
export function Chips<T extends string>(p: Props<T>) {
  return (
    <ToggleGroup
      type="single"
      value={p.value}
      onValueChange={(v) => (v || p.optional) && p.onChange(v as T)}
      aria-label={p.label}
      aria-labelledby={p.labelledBy}
      className={cn("flex flex-wrap justify-start gap-2", p.className)}
    >
      {p.options.map(([v, l]) => (
        <ToggleGroupItem
          key={v}
          value={v}
          className={cn(
            "min-h-11 flex-none rounded-md bg-secondary px-3.5 text-base data-[state=on]:bg-card data-[state=on]:font-semibold data-[state=on]:text-primary data-[state=on]:ring-1 data-[state=on]:ring-inset data-[state=on]:ring-primary/40",
            p.itemClassName,
          )}
        >
          {l}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
