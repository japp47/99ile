import { Component, Suspense, type ReactNode } from "react";

/** Renders `instead` when anything inside it fails to load or to render, and leaves the rest of the page alone. */
export class Quiet extends Component<{ children: ReactNode; instead?: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? (this.props.instead ?? null) : this.props.children;
  }
}

/**
 * A lazy part of a page that the page works without: a picture, a panel, a background task. Without a boundary of its
 * own, one of these failing to load on a poor connection replaced the whole page with an error. `loading` shows until
 * it arrives, `instead` (nothing, unless given) if it never does.
 */
export default function Optional({
  children,
  loading = null,
  instead = null,
}: {
  children: ReactNode;
  loading?: ReactNode;
  instead?: ReactNode;
}) {
  return (
    <Quiet instead={instead}>
      <Suspense fallback={loading}>{children}</Suspense>
    </Quiet>
  );
}

/** For a panel the student opened themselves: it says so when it did not load, with the way out. */
export function LoadFailed() {
  return (
    <div
      role="alert"
      className="fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-xl flex-wrap items-center justify-between gap-3 rounded-xl bg-foreground p-4 text-background shadow-lg lg:bottom-6"
    >
      <p className="text-base">That did not load. Check your connection, then reload the page.</p>
      <button
        type="button"
        onClick={() => location.reload()}
        className="min-h-11 rounded-md bg-background px-4 text-base font-semibold text-foreground"
      >
        Reload
      </button>
    </div>
  );
}
