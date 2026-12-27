import { describe, expect, it } from "vitest";
import html from "../../index.html?raw";
import replays from "../../content/lrdrill/replay.json";
import { GUIDES } from "../data/guides";
import { LR_CATALOG, RC_CATALOG } from "../practice/catalog.gen";
import { isDi } from "../practice/types";
import { CARDS, fixedPages, guidePage, lrPage, pageHtml, rcPage, replayPage } from "./pages";
import { publicPaths } from "./seo";
import { TITLES } from "./titles";

const di = LR_CATALOG.filter((s) => isDi(s.type)).length;
const fixed = fixedPages({ rc: RC_CATALOG.length, lr: LR_CATALOG.length - di, di });
const pages = [
  ...fixed,
  ...GUIDES.map(guidePage),
  ...RC_CATALOG.map(rcPage),
  ...LR_CATALOG.map(lrPage),
  ...replays.map(replayPage),
];

describe("what a shared link shows", () => {
  it("gives every page in the sitemap, every set and every replay its own words", () => {
    const paths = pages.map((p) => p.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const p of publicPaths(GUIDES.map((g) => g.id))) if (p !== "/") expect(paths, p).toContain(p);
    expect(pages.length).toBeGreaterThan(140);
  });
  it("never says the same thing about two pages", () => {
    for (const key of ["name", "headline"] as const)
      expect(new Set(pages.map((p) => p[key])).size, key).toBe(pages.length);
  });
  it("is named as in the tab, and is short enough to be read whole", () => {
    for (const p of fixed) expect(p.name, p.path).toBe(TITLES[p.path]);
    for (const p of pages) {
      expect(p.headline.length, p.path).toBeLessThanOrEqual(90);
      expect(p.description.length, p.path).toBeGreaterThan(40);
      expect(p.description.length, p.path).toBeLessThanOrEqual(200);
      expect(p.description, p.path).toMatch(/[.!?…]$/);
      expect(p.description, p.path).not.toContain("—");
    }
  });
  it("has a picture for each kind, and no picture that nothing uses", () => {
    const drawn = Object.keys(import.meta.glob("../../public/og/*.png")).map((f) =>
      f.replace(/^.*\/(\w+)\.png$/, "$1"),
    );
    expect(drawn.sort()).toEqual(Object.keys(CARDS).sort());
    expect(html).toContain('content="https://99ile.in/og/home.png"');
    expect(html).toContain(`content="${CARDS.home}"`);
  });
});

describe("a page's own HTML", () => {
  const rc = RC_CATALOG.find((s) => s.id === "phil-sentience")!;
  const out = pageHtml(html, rcPage(rc));

  it("names the page in the head and in the text for a reader without scripts, and nothing of the home page is left", () => {
    expect(out).toContain("<title>Can a lobster suffer? CAT RC set · 99ile</title>");
    expect(out).toContain('<link rel="canonical" href="https://99ile.in/practice/rc/phil-sentience" />');
    expect(out).toContain('<meta property="og:title" content="Can a lobster suffer?" />');
    expect(out).toContain('<meta property="og:url" content="https://99ile.in/practice/rc/phil-sentience" />');
    expect(out).toContain('content="https://99ile.in/og/rc.png"');
    expect(out).toContain("<h1>Can a lobster suffer?</h1>");
    expect(out).not.toContain("Stuck between two options");
    expect(out.match(/rel="canonical"/g)).toHaveLength(1);
  });
  it("keeps the scripts exactly as built, so the security policy's hash still matches", () => {
    const scripts = (s: string) => s.match(/<script[\s\S]*?<\/script>/g);
    expect(scripts(out)).toEqual(scripts(html));
  });
  it("escapes a name that would break the tag, and leaves $ signs alone", () => {
    const odd = pageHtml(html, {
      path: "/x",
      name: 'A "quoted" <b> & $1',
      headline: "$& cost",
      description: 'He said "no" to $2 and that was that, twice.',
      card: "home",
    });
    expect(odd).toContain("<title>A &quot;quoted&quot; &lt;b&gt; &amp; $1 · 99ile</title>");
    expect(odd).toContain('content="$&amp; cost"');
  });
  it("stops the build when index.html no longer has a tag it swaps", () => {
    expect(() => pageHtml(html.replace(/<meta property="og:title"[^>]*>/, ""), rcPage(rc))).toThrow(/og:title/);
  });
});
