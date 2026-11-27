// Builds the LinkedIn project deck from docs/linkedin-deck/deck.html: one PDF (1920x1080 pages) and a PNG per slide.
// usage: node scripts/media/build-deck.mjs <outDir>   (needs playwright-core and Chrome)
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = process.env.GST_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SRC = path.join(ROOT, "docs/linkedin-deck/deck.html"), OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(pathToFileURL(SRC).href, { waitUntil: "networkidle" });
await p.evaluate(() => document.fonts.ready);
await p.pdf({ path: path.join(OUT, "Gower-Street-Project-Deck.pdf"), width: "1920px", height: "1080px", printBackground: true, preferCSSPageSize: true });
const n = await p.locator("section.slide").count();
for (let i = 0; i < n; i++) {
  await p.locator("section.slide").nth(i).screenshot({ path: path.join(OUT, `Gower-Street-${String(i + 1).padStart(2, "0")}.png`) });
}
await b.close();
console.log("wrote", n, "slides to", OUT);
