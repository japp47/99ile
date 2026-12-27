import { useEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ChevronDown, Menu, Search as SearchIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStore } from "../lib/store";
import { hasOwnPlan } from "../practice/streak";
import Brand from "./Brand";
import AccountButton from "./AccountButton";
import InstallButton from "./InstallButton";
import ThemeToggle from "./ThemeToggle";

/** match: other addresses where this item is the current page (Practice is current on /varc/practice too). */
export interface SiteNavItem {
  to: string;
  label: string;
  soon?: boolean;
  /** Only where the bar has room for it. */ wide?: boolean;
  end?: boolean;
  match?: RegExp;
}
/** Practice and every section's practice page (D39), and the players under /practice. */
export const PRACTICE_PATH = /^\/((varc|dilr|quant)\/)?practice(\/|$)/;

/** A nav link that is also current on the item's `match` addresses, with aria-current set either way. */
export function SiteNavLink({
  item,
  className,
  onClick,
  title,
  children,
}: {
  item: Pick<SiteNavItem, "to" | "end" | "match">;
  className: (active: boolean) => string;
  onClick?: () => void;
  title?: string;
  children: ReactNode;
}) {
  const { pathname } = useLocation();
  if (item.match?.test(pathname))
    return (
      <Link to={item.to} aria-current="page" className={className(true)} onClick={onClick} title={title}>
        {children}
      </Link>
    );
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) => className(isActive)}
      onClick={onClick}
      title={title}
    >
      {children}
    </NavLink>
  );
}

interface SiteHeaderProps {
  landing: boolean;
  /** The "All pages" panel (components/AllPages.tsx, loaded on demand), shown while open. */
  panel: ReactNode;
  /** Starts loading the panel, on hover or focus of its button, so a click opens it at once. */
  onLoadPanel: () => unknown;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLoadMenu: () => unknown;
  onOpenMenu: () => void;
  onOpenSearch: () => void;
}

const LANDING_LINKS: SiteNavItem[] = [
  { to: "/varc", label: "VARC" },
  { to: "/dilr", label: "DILR" },
  { to: "/quant", label: "Quant", soon: true },
  { to: "/practice", label: "Practice" },
  { to: "/hold", label: "Hold or Switch", wide: true },
];
/**
 * The landing page is the one wide screen with no sidebar, so Today could only be reached through All pages or
 * search. It joins the bar first, where the sidebar also puts it (the wordmark beside it is Home), and only for a
 * student who has a plan: to anyone else it would lead to an empty day. It is an ordinary link, because the page
 * already shows the day's ring and minutes just below; a second copy up here would only repeat them.
 */
const TODAY_LINK: SiteNavItem = { to: "/today", label: "Today" };

export default function SiteHeader({
  landing,
  panel,
  onLoadPanel,
  open,
  onOpenChange,
  onLoadMenu,
  onOpenMenu,
  onOpenSearch,
}: SiteHeaderProps) {
  const root = useRef<HTMLElement>(null);
  const { state } = useStore();
  const planned = useMemo(() => hasOwnPlan(state), [state]);
  useEffect(() => {
    if (!open) return;
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") onOpenChange(false);
    };
    const outside = (event: MouseEvent) => {
      const at = event.target as Element;
      if (at.closest?.("[role=dialog]")) return; // the phone's menu, which is not inside this header
      if (!root.current?.contains(at)) onOpenChange(false);
    };
    window.addEventListener("keydown", key);
    window.addEventListener("mousedown", outside);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("mousedown", outside);
    };
  }, [open, onOpenChange]);

  const linkClass =
    "shrink-0 rounded-md px-2 py-2 text-base font-medium text-foreground/80 transition-colors hover:bg-card hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none xl:px-3.5";
  return (
    <>
      {/* The sidebar's tone, as on a phone, and the glass hairline with a little shadow: the page scrolls under it, so it needs an edge of its own. */}
      {landing && (
        <header
          ref={root}
          className="sticky top-0 z-40 hidden bg-sidebar px-gutter shadow-[0_1px_0_var(--glass-edge),0_8px_20px_-16px_var(--glass-shadow)] lg:block"
        >
          <div className="mx-auto flex h-[4.5rem] max-w-[1440px] items-center gap-6 xl:gap-10">
            <Brand />
            {/* Where to go sits with the name; the tools and the account keep to the other end. */}
            <nav aria-label="Main" className="flex shrink-0 items-center xl:gap-1">
              {(planned ? [TODAY_LINK, ...LANDING_LINKS] : LANDING_LINKS).map((item) => (
                <Link key={item.to} to={item.to} className={cn(linkClass, item.wide && "max-[1400px]:hidden")}>
                  {item.label}
                  {item.soon && <span className="ml-1.5 text-sm font-normal text-muted-foreground">Soon</span>}
                </Link>
              ))}
              <a href="/#about" className={linkClass}>
                About
              </a>
            </nav>
            <div className="ml-auto flex min-w-0 items-center gap-1">
              {/* The sidebar's search field where there is room for it, an icon where there is not. */}
              <button
                type="button"
                onClick={onOpenSearch}
                aria-label="Search"
                title="Search (⌘K)"
                aria-keyshortcuts="Meta+K Control+K"
                className="flex h-11 w-11 shrink-0 items-center justify-center gap-2.5 rounded-lg text-foreground/75 transition-colors hover:bg-card hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none xl:mr-2 xl:w-52 xl:min-w-36 xl:shrink xl:justify-start xl:bg-foreground/[0.05] xl:px-3.5"
              >
                <SearchIcon className="size-5 shrink-0" aria-hidden />
                <span className="hidden text-base xl:inline">Search</span>
                <kbd className="ml-auto hidden rounded-md bg-card px-1.5 py-0.5 text-sm text-muted-foreground xl:inline">
                  ⌘K
                </kbd>
              </button>
              <ThemeToggle />
              <InstallButton hideWhenInstalled />
              <AccountButton withLabel />
              <button
                type="button"
                aria-expanded={open}
                aria-controls="all-pages"
                onClick={() => onOpenChange(!open)}
                onPointerEnter={() => {
                  void onLoadPanel();
                }}
                onFocus={() => {
                  void onLoadPanel();
                }}
                className={cn(
                  "ml-1 inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-foreground/[0.05] px-3.5 text-base font-medium whitespace-nowrap text-foreground transition-colors hover:bg-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  open && "bg-card",
                )}
              >
                All pages
                <ChevronDown
                  className={cn("size-4 transition-transform motion-reduce:transition-none", open && "rotate-180")}
                  aria-hidden
                />
              </button>
            </div>
          </div>
          {open && panel}
        </header>
      )}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-2 bg-sidebar px-gutter lg:hidden">
        <Brand fit />
        <div className="-mr-2 flex shrink-0 items-center gap-1">
          <ThemeToggle />
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search"
            title="Search"
            aria-keyshortcuts="Meta+K Control+K"
            className="grid size-11 place-items-center rounded-md text-foreground/75 transition-colors hover:bg-card hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <SearchIcon className="size-5" aria-hidden />
          </button>
          <InstallButton />
          <AccountButton />
          <button
            type="button"
            className="grid size-11 place-items-center rounded-md hover:bg-card"
            aria-label="Open menu"
            aria-expanded={open}
            onPointerDown={() => {
              void onLoadMenu();
            }}
            onClick={onOpenMenu}
          >
            <Menu className="size-6" />
          </button>
        </div>
      </header>
    </>
  );
}
