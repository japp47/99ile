import {
  createContext,
  isValidElement,
  lazy,
  Suspense,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from "react";

/**
 * Pages whose code is on its way. React keeps the page in front of the student until the next one is ready, which on a
 * slow phone looks as if the tap did nothing, so Layout shows a bar while this is true. Not for the first moments: a
 * page that comes at once needs no sign.
 */
const AFTER_MS = 250;
let coming = 0,
  late = false;
const subs = new Set<() => void>();
const tell = (v: boolean) => {
  if (late === v) return;
  late = v;
  subs.forEach((f) => f());
};

export async function follow<T>(load: Promise<T>): Promise<T> {
  coming++;
  const timer = setTimeout(() => tell(true), AFTER_MS);
  try {
    return await load;
  } finally {
    clearTimeout(timer);
    if (--coming === 0) tell(false);
  }
}

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
export const usePageLoading = () =>
  useSyncExternalStore(
    subscribe,
    () => late,
    () => false,
  );

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- as React's own `lazy` takes any props
type Any = ComponentType<any>;
type Load<T> = () => Promise<{ default: T }>;

/**
 * `lazy` for something fetched before it is asked for: the phone menu, search. React holds a lazy part back for up to
 * 300 ms after its placeholder shows, even with the code already here, so once it is here it is drawn directly.
 * Returns the component and the function that fetches it ahead; if that fails, it is asked for again when used.
 */
export function lazyReady<T extends Any>(load: Load<T>): [T, () => void] {
  let here: T | null = null;
  const get = async () => {
    const m = await load();
    here = m.default;
    return m;
  };
  const Later = lazy(get);
  // The choice is made once per use, so the part never remounts, and loses what was typed, when its code arrives.
  const Part = (props: object) => {
    const [Now] = useState<Any>(() => here ?? Later);
    return <Now {...props} />;
  };
  return [Part as T, () => void get().catch(() => undefined)];
}

const Placeholder = createContext<ReactNode>(null);
/** Where pages are drawn. `loading` stands in for one whose code is on its way. */
export const PageSlot = ({ loading, children }: { loading: ReactNode; children: ReactNode }) => (
  <Placeholder value={loading}>
    <Suspense fallback={loading}>{children}</Suspense>
  </Placeholder>
);

const loaders = new WeakMap<object, () => Promise<unknown>>();
const arrivedAt = typeof location === "undefined" ? "" : location.pathname;

/**
 * A page that loads when it is first opened. Moving to it, the page before stays until this one is ready (the router
 * asks for that). On arrival there is no page before, only the placeholder, and there the code is waited for here
 * rather than by `lazy`, for the 300 ms above.
 */
export function page<T extends Any>(load: Load<T>): T {
  let here: T | null = null;
  const get = async () => {
    const m = await follow(load());
    here = m.default;
    return m;
  };
  const Later = lazy(get);
  const Page = (props: object) => {
    const [Now, setNow] = useState<Any | null>(() => here ?? (location.pathname === arrivedAt ? null : Later));
    const loading = useContext(Placeholder);
    useEffect(() => {
      if (Now) return;
      let live = true;
      get().then(
        (m) => live && setNow(() => m.default),
        (e: unknown) =>
          live &&
          setNow(() => {
            throw e; // while drawing, so that the page's error screen shows (RouteError in App.tsx)
          }),
      );
      return () => {
        live = false;
      };
    }, [Now]);
    return Now ? <Now {...props} /> : loading;
  };
  loaders.set(Page, get);
  return Page as T;
}

/** Asks for the code of these pages now, before React starts drawing. One that fails is asked for again when drawn. */
export function fetchPages(elements: ReactNode[]): void {
  elements.forEach((el) => {
    if (isValidElement(el) && typeof el.type === "function")
      loaders
        .get(el.type)?.()
        .catch(() => undefined);
  });
}
