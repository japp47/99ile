import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { API_ENABLED } from "@/lib/api";
import { downloadBackup, downloadFile } from "@/lib/backup";
import { todayIso } from "@/lib/date";
import { useStore } from "@/lib/store";
import { loadLedger } from "@/lib/sync/ledger";
import { unreadableSave, type SaveProblem } from "@/lib/tabs";

const TITLE: Record<SaveProblem, string> = {
  full: "Your last changes are not saved",
  blocked: "This browser is not letting 99ile save",
  unreadable: "Your saved progress could not be read",
};

function words(problem: SaveProblem, syncOn: boolean): string {
  switch (problem) {
    case "full":
      return "This browser has no room left for 99ile, so your newest work is only in this tab. Download a backup before you close it, then write to us and we will help you make room.";
    case "blocked":
      return "Anything you do now is lost when you close this tab. Turn off private browsing or allow site data for 99ile, or download a backup before you leave.";
    case "unreadable":
      return syncOn
        ? "The copy in this browser is damaged. Your synced progress is coming back by itself. The damaged copy is kept until you download it."
        : "The copy in this browser is damaged. It is kept whole until you download it. Restore your last backup in Settings, or send us the file and we will try to repair it.";
  }
}

/**
 * Shown above every page while something the student did is not safely stored: storage full or blocked, or a save that
 * could not be read. Loaded only then (Layout). The damaged copy can be let go only once it has been downloaded.
 */
export default function SaveNotice({ problem }: { problem: SaveProblem }) {
  const { state, startFresh } = useStore();
  const [got, setGot] = useState(false);
  const syncOn = API_ENABLED && loadLedger().on;
  const damaged = problem === "unreadable";
  // It appears at the top while the student is usually further down, on the thing that did not save: so it also calls.
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!box.current || box.current.getBoundingClientRect().bottom > 0) return;
    const id = toast(TITLE[problem], {
      duration: Infinity,
      action: { label: "What to do", onClick: () => box.current?.scrollIntoView({ block: "center" }) },
    });
    return () => void toast.dismiss(id);
  }, [problem]);
  return (
    <section
      ref={box}
      role="alert"
      aria-labelledby="save-notice"
      className="mx-auto mb-8 flex w-full max-w-[1120px] flex-col gap-4 rounded-2xl bg-warning-soft p-5 sm:px-7 sm:py-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id="save-notice" className="text-heading font-semibold">
          {TITLE[problem]}
        </h2>
        <p className="measure text-base">{words(problem, syncOn)}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={() => {
            if (damaged) downloadFile(unreadableSave() ?? "", `99ile-damaged-${todayIso()}.txt`);
            else downloadBackup(state);
            setGot(true);
          }}
        >
          {damaged ? "Download the damaged copy" : "Download backup"}
        </Button>
        {damaged && !syncOn && (
          <Button asChild variant="outline">
            <Link to="/settings">Restore a backup</Link>
          </Button>
        )}
        {damaged && got && (
          <Button variant="ghost" onClick={startFresh}>
            I have the file, carry on
          </Button>
        )}
        {problem === "full" && (
          <Button asChild variant="ghost">
            <Link to="/contact">Write to us</Link>
          </Button>
        )}
      </div>
    </section>
  );
}
