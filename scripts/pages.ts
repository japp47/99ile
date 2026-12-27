/**
 * Writes one HTML file per public page after the build (src/lib/pages.ts), so a shared link shows its own title,
 * sentence and picture. "/practice/rc/x" becomes dist/practice/rc/x.html, which Cloudflare Pages serves at that address
 * (a folder with an index.html would redirect to a trailing slash). Any address without a file still gets index.html.
 * Runs after `vite build`, so the service worker's list, made during it, never holds these: offline, a page opens from
 * the one cached index.html as before.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import replays from "../content/lrdrill/replay.json";
import { GUIDES } from "../src/data/guides";
import { CARDS, fixedPages, guidePage, lrPage, pageHtml, rcPage, replayPage } from "../src/lib/pages";
import { LR_CATALOG, RC_CATALOG } from "../src/practice/catalog.gen";
import { isDi } from "../src/practice/types";

for (const card of Object.keys(CARDS))
  if (!existsSync(`dist/og/${card}.png`)) throw new Error(`public/og/${card}.png is missing: run npm run og`);

const di = LR_CATALOG.filter((s) => isDi(s.type)).length;
const pages = [
  ...fixedPages({ rc: RC_CATALOG.length, lr: LR_CATALOG.length - di, di }),
  ...GUIDES.map(guidePage),
  ...RC_CATALOG.map(rcPage),
  ...LR_CATALOG.map(lrPage),
  ...replays.map(replayPage),
];
const index = readFileSync("dist/index.html", "utf8");
for (const p of pages) {
  const file = `dist${p.path}.html`;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, pageHtml(index, p));
}
console.log(`dist: ${pages.length} pages with their own title and preview`);
