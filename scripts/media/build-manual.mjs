// Builds the user manual PDF from docs/manual/manual.html (A4), copies it to public/manual.pdf for the app,
// and renders the cover as docs/manual-cover.png for the README.
// usage: node scripts/media/build-manual.mjs        (needs playwright-core and Chrome)
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SRC = path.join(ROOT, "docs/manual/manual.html"), PDF = path.join(ROOT, "docs/Gower-Street-Terminal-Manual.pdf");
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage();
await p.goto(pathToFileURL(SRC).href, { waitUntil: "networkidle" });
await p.evaluate(() => document.fonts.ready);
await p.pdf({ path: PDF, format: "A4", printBackground: true, preferCSSPageSize: true });
fs.copyFileSync(PDF, path.join(ROOT, "public/manual.pdf"));
// README cover image: the first page at 600 px wide
const c = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 0.76 });
await c.goto(pathToFileURL(SRC).href, { waitUntil: "networkidle" }); await c.evaluate(() => document.fonts.ready);
await c.screenshot({ path: path.join(ROOT, "docs/manual-cover.png"), clip: { x: 0, y: 0, width: 794, height: 1123 } });
await b.close();
console.log("wrote", PDF, "public/manual.pdf and docs/manual-cover.png");
