import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { useFocus } from "../../lib/focus";
import { useInPanel } from "../../lib/panel";

// The passage (or set) and its questions, side by side or one at a time. In a file of its own, so a logical reasoning set
// does not load the reading player to get it.

/** Passage or question, for phones, where the two cannot sit side by side. */
export function PaneSwitch({
  pane,
  setPane,
  q,
  p = "Passage",
}: {
  pane: "p" | "q";
  setPane: (p: "p" | "q") => void;
  q: string;
  p?: string;
}) {
  // The extension's side panel shows no passage: it stays on the article's own page, highlighted (F53, D110).
  if (useInPanel()) return null;
  return (
    <ToggleGroup
      type="single"
      value={pane}
      onValueChange={(v) => v && setPane(v as "p" | "q")}
      className="w-full rounded-lg bg-secondary p-1 lg:hidden"
      aria-label="Show"
    >
      <ToggleGroupItem
        value="p"
        className="h-10 flex-1 rounded-md text-base data-[state=on]:bg-card data-[state=on]:font-semibold"
      >
        {p}
      </ToggleGroupItem>
      <ToggleGroupItem
        value="q"
        className="h-10 flex-1 rounded-md text-base data-[state=on]:bg-card data-[state=on]:font-semibold"
      >
        {q}
      </ToggleGroupItem>
    </ToggleGroup>
  );
}

/** Passage beside the questions on a wide screen; one or the other on a phone. */
export function Split({ pane, children }: { pane: "p" | "q"; children: [ReactNode, ReactNode] }) {
  // In the extension's side panel the article beside it is the passage: only the questions side is shown.
  if (useInPanel()) return <div className="flex min-w-0 flex-col gap-4">{children[1]}</div>;
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-8">
      <div
        className={cn(
          "min-w-0 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto",
          pane === "q" && "max-lg:hidden",
        )}
      >
        {children[0]}
      </div>
      <div className={cn("flex min-w-0 flex-col gap-4", pane === "p" && "max-lg:hidden")}>{children[1]}</div>
    </div>
  );
}

/**
 * On a phone a long passage pushes the question out of reach, so a bar above the bottom navigation goes straight to it.
 * It sits higher while the focus timer bar is showing. Render it only while the passage pane is open.
 */
export function PaneJump({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  const { run } = useFocus();
  // The extension's side panel has no bottom bar and no focus bar: the jump sits at its bottom edge.
  const panel = useInPanel();
  return (
    <>
      <div className={cn("lg:hidden", run && !panel ? "h-40" : "h-20")} aria-hidden />
      <div
        className={cn(
          "fixed inset-x-0 z-30 bg-background/95 px-gutter py-3 backdrop-blur-sm lg:hidden",
          panel
            ? "bottom-0 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
            : run
              ? "bottom-[calc(15rem+env(safe-area-inset-bottom))]"
              : "bottom-[calc(4rem+env(safe-area-inset-bottom))]",
        )}
      >
        <Button className="w-full" onClick={onClick}>
          {children}
          <ArrowRight aria-hidden />
        </Button>
      </div>
    </>
  );
}

/** Shows the question pane from the top, for screens that keep their question near the top. */
export const showQuestion = (setPane: (p: "p" | "q") => void) => {
  setPane("q");
  window.scrollTo(0, 0);
};
