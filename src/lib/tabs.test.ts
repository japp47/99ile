import { beforeEach, describe, expect, it, vi } from "vitest";
import { blankState, normalize, STORAGE_KEY, type AppState } from "./state";

// One localStorage shared by two "tabs": two separate copies of the module, as two tabs have.
let store: Map<string, string>;
beforeEach(() => {
  store = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  });
  vi.resetModules();
});

const tabsModule = async () => {
  vi.resetModules();
  return import("./tabs");
};
const att = (id: string) => ({
  id,
  d: "2026-10-21",
  set: "s",
  mode: "library" as const,
  ans: [0],
  c: 1,
  w: 0,
  secs: 60,
  first: 0,
});
const edit = (st: AppState, f: (s: AppState) => void) => {
  const n = structuredClone(st);
  f(n);
  return normalize(JSON.parse(JSON.stringify(n)));
};
const disk = () => normalize(JSON.parse(store.get(STORAGE_KEY)!));
/** What the store does with another tab's save: take it, or merge this tab's unsaved edit into it. */
const hear = (T: typeof import("./tabs"), mine: AppState, raw: string) => {
  const { was, theirs, needsSave } = T.fromOtherTab(raw);
  const st = was && mine !== was ? T.merge3(was, mine, theirs) : theirs;
  return { st, needsSave: needsSave || st !== theirs };
};

describe("two tabs saving", () => {
  it("a tab that saves after another keeps both edits instead of overwriting", async () => {
    const A = await tabsModule(),
      B = await tabsModule();
    const a0 = A.loadTracked(),
      b0 = B.loadTracked();
    const a1 = edit(a0, (s) => {
      s.rcAttempts.push(att("from-A"));
    });
    expect(A.commit(a1).merged).toBeUndefined();
    // B has not heard of A's save yet and saves its own edit.
    const b1 = edit(b0, (s) => {
      s.errors.push({ id: "from-B", d: "2026-10-21", sec: "VARC", t: "Tone", trap: "", src: "", why: "", fix: "" });
    });
    const res = B.commit(b1);
    expect(res.merged).toBeDefined();
    expect(disk().rcAttempts.map((x) => x.id)).toEqual(["from-A"]);
    expect(disk().errors.map((x) => x.id)).toEqual(["from-B"]);
  });

  it("the other tab's save arriving during an unsaved edit is merged, not taken over it", async () => {
    const A = await tabsModule(),
      B = await tabsModule();
    const a0 = A.loadTracked(),
      b0 = B.loadTracked();
    A.commit(
      edit(a0, (s) => {
        s.ticks["guide-a"] = 1;
      }),
    );
    const bEditing = edit(b0, (s) => {
      s.ticks["guide-b"] = 1;
    });
    const r = hear(B, bEditing, store.get(STORAGE_KEY)!);
    expect(r.needsSave).toBe(true);
    expect(Object.keys(r.st.ticks).sort()).toEqual(["guide-a", "guide-b"]);
    B.commit(r.st);
    expect(Object.keys(disk().ticks).sort()).toEqual(["guide-a", "guide-b"]);
  });

  it("with nothing unsaved, a tab simply takes the other tab's save", async () => {
    const A = await tabsModule(),
      B = await tabsModule();
    const a0 = A.loadTracked(),
      b0 = B.loadTracked();
    A.commit(
      edit(a0, (s) => {
        s.ticks["x"] = 1;
      }),
    );
    const r = hear(B, b0, store.get(STORAGE_KEY)!);
    expect(r.needsSave).toBe(false);
    expect(r.st.ticks).toEqual({ x: 1 });
  });

  it("both tabs change the same day: the minutes of both are kept", async () => {
    const A = await tabsModule(),
      B = await tabsModule();
    const a0 = A.loadTracked(),
      b0 = B.loadTracked();
    A.commit(
      edit(a0, (s) => {
        s.days["2026-10-21"] = { done: { "varc:rc": 30 } };
      }),
    );
    B.commit(
      edit(b0, (s) => {
        s.days["2026-10-21"] = { done: { "varc:va": 20 } };
      }),
    );
    expect(disk().days["2026-10-21"].done).toEqual({ "varc:rc": 30, "varc:va": 20 });
  });

  it("a deletion in one tab and no change in the other stays deleted", async () => {
    store.set(
      STORAGE_KEY,
      JSON.stringify(
        edit(blankState(), (s) => {
          s.rcAttempts.push(att("old"));
        }),
      ),
    );
    const A = await tabsModule(),
      B = await tabsModule();
    const a0 = A.loadTracked(),
      b0 = B.loadTracked();
    A.commit(
      edit(a0, (s) => {
        s.rcAttempts = [];
      }),
    );
    B.commit(
      edit(b0, (s) => {
        s.ticks["t"] = 1;
      }),
    );
    expect(disk().rcAttempts).toEqual([]);
    expect(disk().ticks).toEqual({ t: 1 });
  });

  it("many interleaved saves from two tabs lose nothing", async () => {
    const A = await tabsModule(),
      B = await tabsModule();
    let a = A.loadTracked(),
      b = B.loadTracked();
    for (let i = 0; i < 40; i++) {
      if (i % 3 === 0) {
        const r = hear(B, b, store.get(STORAGE_KEY) ?? JSON.stringify(b));
        b = r.st;
        if (r.needsSave) B.commit(b);
      }
      a = edit(a, (s) => {
        s.ticks["a" + i] = 1;
      });
      const ra = A.commit(a);
      a = ra.merged ?? a;
      b = edit(b, (s) => {
        s.ticks["b" + i] = 1;
      });
      const rb = B.commit(b);
      b = rb.merged ?? b;
    }
    const keys = Object.keys(disk().ticks);
    expect(keys.length).toBe(80);
  });
});

describe("a tab from before an update", () => {
  /** What an older version of the site writes: every field it knows, and not the ones added since. */
  const without = (st: AppState, field: string) => {
    const raw = JSON.parse(JSON.stringify(st)) as Record<string, unknown>;
    delete raw[field];
    return JSON.stringify(raw);
  };
  const run: AppState["holdRuns"][0] = {
    id: "h1",
    d: "2026-12-27",
    k: "cr:x",
    mode: "daily",
    first: 1,
    last: 1,
    was: true,
    ok: true,
    secs: 60,
  };

  it("saving without a field it does not know does not empty the field here", async () => {
    const T = await tabsModule();
    const st = edit(T.loadTracked(), (s) => {
      s.holdRuns.push(run);
    });
    T.commit(st);
    expect(st.holdRuns).toHaveLength(1);
    const old = without(
      edit(st, (s) => {
        s.ticks["guide-a"] = 1;
      }),
      "holdRuns",
    );
    store.set(STORAGE_KEY, old);
    store.set(T.VERSION_KEY, "old-tab");
    const r = hear(T, T.baseState()!, old);
    expect(r.st.holdRuns).toHaveLength(1);
    expect(r.st.ticks).toEqual({ "guide-a": 1 });
    expect(r.needsSave).toBe(true); // storage lacks the field until this tab writes it back
  });

  it("the same when this tab saves first and finds the older copy", async () => {
    const T = await tabsModule();
    const st = edit(T.loadTracked(), (s) => {
      s.holdRuns.push(run);
    });
    T.commit(st);
    store.set(STORAGE_KEY, without(st, "holdRuns"));
    store.set(T.VERSION_KEY, "old-tab");
    T.commit(
      edit(st, (s) => {
        s.ticks["guide-b"] = 1;
      }),
    );
    expect(disk().holdRuns).toHaveLength(1);
    expect(disk().ticks).toEqual({ "guide-b": 1 });
  });

  it("carries a field from a newer version through its own saves", async () => {
    store.set(STORAGE_KEY, JSON.stringify({ ...blankState(), future: [{ id: "f1" }] }));
    const T = await tabsModule();
    T.commit(
      edit(T.loadTracked(), (s) => {
        s.ticks["guide-a"] = 1;
      }),
    );
    expect(JSON.parse(store.get(STORAGE_KEY)!).future).toEqual([{ id: "f1" }]);
    // Deleting everything deletes it too.
    T.commit(blankState());
    expect(JSON.parse(store.get(STORAGE_KEY)!).future).toBeUndefined();
  });
});

describe("a save that cannot be read", () => {
  const cut = JSON.stringify(
    edit(blankState(), (s) => {
      s.rcAttempts.push(att("a1"), att("a2"));
    }),
  ).slice(0, -1);

  it("is put aside whole before anything is written, and let go only when the student says so", async () => {
    store.set(STORAGE_KEY, cut);
    const T = await tabsModule();
    const st = T.loadTracked();
    expect(st.rcAttempts).toEqual([]);
    expect(T.hasUnreadable()).toBe(true);
    T.commit(
      edit(st, (s) => {
        s.ticks["t"] = 1;
      }),
    );
    expect(T.unreadableSave()).toBe(cut);
    // Still offered after a reload.
    const again = await tabsModule();
    again.loadTracked();
    expect(again.unreadableSave()).toBe(cut);
    again.forgetUnreadable();
    expect(again.hasUnreadable()).toBe(false);
    expect(store.has(again.UNREADABLE_KEY)).toBe(false);
  });

  it("with no room to put it aside, nothing is saved over it until the student decides", async () => {
    store.set(STORAGE_KEY, cut);
    const T = await tabsModule();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        if (k === T.UNREADABLE_KEY) throw new Error("QuotaExceededError");
        store.set(k, v);
      },
      removeItem: (k: string) => store.delete(k),
    });
    const st = T.loadTracked();
    expect(T.commit(edit(st, () => {})).problem).toBe("unreadable");
    expect(store.get(STORAGE_KEY)).toBe(cut);
    expect(T.unreadableSave()).toBe(cut);
    T.forgetUnreadable();
    expect(T.commit(edit(st, () => {})).problem).toBeUndefined();
    expect(disk().rcAttempts).toEqual([]);
  });

  it("left by another tab never replaces what this one has", async () => {
    store.set(STORAGE_KEY, cut + "}");
    const T = await tabsModule();
    const st = T.loadTracked();
    store.set(STORAGE_KEY, cut);
    store.set(T.VERSION_KEY, "other");
    T.commit(
      edit(st, (s) => {
        s.ticks["t"] = 1;
      }),
    );
    expect(disk().rcAttempts.map((a) => a.id)).toEqual(["a1", "a2"]);
  });
});

describe("a save that fails", () => {
  const failing = (full: boolean) =>
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => {
        if (!full) throw new Error("SecurityError");
        return store.get(k) ?? null;
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => {},
    });

  it("says whether storage is full or switched off, and the old copy stays", async () => {
    const T = await tabsModule();
    const st = T.loadTracked();
    T.commit(
      edit(st, (s) => {
        s.ticks["old"] = 1;
      }),
    );
    failing(true);
    expect(T.commit(edit(st, () => {})).problem).toBe("full");
    expect(disk().ticks).toEqual({ old: 1 });
    failing(false);
    expect(T.commit(edit(st, () => {})).problem).toBe("blocked");
  });
});
