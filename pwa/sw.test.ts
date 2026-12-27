import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The service worker, run as written (pwa/sw.js) against a small stand-in for the browser. What must never break: a
 * page sent in place of a script is not stored and not served (D117), and a deploy that goes wrong leaves the version
 * before working.
 */
const ORIGIN = "https://99ile.in";
const at = (f: string) => `${ORIGIN}/${f}`;
const script = (text: string) => new Response(text, { headers: { "content-type": "text/javascript" } });
const htmlPage = () => new Response("<!doctype html>", { headers: { "content-type": "text/html; charset=utf-8" } });

type Handler = (e: Record<string, unknown>) => void;
let stores: Map<string, Map<string, Response>>;
let host: Record<string, () => Response>;
const fetched = vi.fn();

const keyOf = (x: string | URL | Request) => (x instanceof Request ? x.url : String(x));
const caches = {
  open: (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name)!;
    return Promise.resolve({ put: (u: URL, r: Response) => Promise.resolve(void store.set(keyOf(u), r)) });
  },
  match: (u: string | URL | Request) =>
    Promise.resolve([...stores.values()].map((s) => s.get(keyOf(u))?.clone()).find((r) => r)),
  keys: () => Promise.resolve([...stores.keys()]),
  delete: (name: string) => Promise.resolve(stores.delete(name)),
};

function start(version: string, files: string[]) {
  const on: Record<string, Handler> = {};
  const self = {
    location: new URL(ORIGIN),
    addEventListener: (type: string, f: Handler) => void (on[type] = f),
    skipWaiting: vi.fn(),
    clients: { claim: vi.fn() },
  };
  const code = readFileSync("pwa/sw.js", "utf8")
    .replace("__VERSION__", version)
    .replace("__BASE__", "/")
    .replace('["__FILES__"]', JSON.stringify(files));
  const get = (u: URL | Request, init?: RequestInit) => {
    const f = new URL(keyOf(u)).pathname.slice(1);
    fetched(f, init?.cache);
    return host[f] ? Promise.resolve(host[f]()) : Promise.reject(new TypeError("Failed to fetch"));
  };
  runInNewContext(code, { self, caches, fetch: get, URL, Response, Promise });
  const wait = async (type: string) => {
    let done: unknown;
    on[type]({ waitUntil: (p: unknown) => (done = p) });
    await done;
  };
  return {
    self,
    install: () => wait("install"),
    activate: () => wait("activate"),
    ask: async (f: string) => {
      let answer: unknown;
      on.fetch({ request: new Request(at(f)), respondWith: (p: unknown) => (answer = p) });
      return (await answer) as Response;
    },
  };
}
const asked = () => fetched.mock.calls.map(([f]) => f as string).sort();

beforeEach(() => {
  stores = new Map();
  host = {
    "index.html": htmlPage,
    "assets/a-1.js": () => script("a"),
    "assets/b-1.js": () => script("b"),
    "assets/b-2.js": () => script("b, changed"),
  };
  fetched.mockClear();
});

describe("installing a version", () => {
  const first = () => start("one", ["index.html", "assets/a-1.js", "assets/b-1.js"]);
  const second = () => start("two", ["index.html", "assets/a-1.js", "assets/b-2.js"]);

  it("fetches everything the first time, past the browser's cache", async () => {
    await first().install();
    expect(asked()).toEqual(["assets/a-1.js", "assets/b-1.js", "index.html"]);
    expect(fetched.mock.calls.every(([, cache]) => cache === "reload")).toBe(true);
  });
  it("then only what changed, and pages always; the version before goes once the new one starts", async () => {
    await first().install();
    fetched.mockClear();
    const sw = second();
    await sw.install();
    expect(asked()).toEqual(["assets/b-2.js", "index.html"]);
    await sw.activate();
    expect([...stores.keys()]).toEqual(["cat-prep-two"]);
    fetched.mockClear();
    expect(await (await sw.ask("assets/a-1.js")).text()).toBe("a");
    expect(asked()).toEqual([]);
  });
  it("does not carry over a page stored under a script's name", async () => {
    await first().install();
    stores.get("cat-prep-one")!.set(at("assets/a-1.js"), htmlPage());
    fetched.mockClear();
    await second().install();
    expect(asked()).toContain("assets/a-1.js");
    expect(await stores.get("cat-prep-two")!.get(at("assets/a-1.js"))!.text()).toBe("a");
  });
  it("fails when the host sends a page for a script, and the version before stays", async () => {
    await first().install();
    host["assets/b-2.js"] = htmlPage;
    const sw = second();
    await expect(sw.install()).rejects.toThrow("Not ready: assets/b-2.js");
    expect(sw.self.skipWaiting).not.toHaveBeenCalled();
    expect(stores.get("cat-prep-one")!.size).toBe(3);
  });
});

describe("answering for a file", () => {
  it("asks again for a page in place of a script, and never serves one", async () => {
    const sw = start("one", []);
    host["assets/a-1.js"] = vi.fn().mockReturnValueOnce(htmlPage()).mockReturnValueOnce(script("a"));
    expect(await (await sw.ask("assets/a-1.js")).text()).toBe("a");
    host["assets/b-1.js"] = htmlPage;
    expect((await sw.ask("assets/b-1.js")).type).toBe("error");
  });
});
