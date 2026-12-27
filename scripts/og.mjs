/**
 * Draws the share pictures in public/og from scripts/og.html, with the Chrome already on this computer (no package).
 * Run `npm run og` after editing a card, look at the pictures, and commit them: the build only checks they exist.
 * CHROME can name another Chromium.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const chrome = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const page = pathToFileURL(resolve("scripts/og.html")).href;
const cards = [...readFileSync("scripts/og.html", "utf8").matchAll(/<section class="card" id="(\w+)"/g)].map(
  (m) => m[1],
);
mkdirSync("public/og", { recursive: true });
for (const c of cards) {
  const out = resolve(`public/og/${c}.png`);
  execFileSync(
    chrome,
    [
      "--headless",
      "--disable-gpu",
      "--hide-scrollbars",
      "--force-device-scale-factor=1",
      "--window-size=1200,630",
      "--virtual-time-budget=1500",
      `--screenshot=${out}`,
      `${page}#${c}`,
    ],
    { stdio: "ignore", timeout: 30_000 },
  );
  console.log(`public/og/${c}.png ${(statSync(out).size / 1024).toFixed(0)} KB`);
}
// Links shared before 26 Dec 2026 ask for the old address.
copyFileSync("public/og/home.png", "public/og.png");
