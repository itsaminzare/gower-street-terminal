// Renders a still frame of the site's liquid green background (public/liquid.js) to a PNG.
// usage: node scripts/media/liquid-still.mjs <out.png> <width> <height> [seed] [time]   (needs playwright-core and Chrome)
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const [OUT, W = 1240, H = 1754, SEED = 3, T = 30] = process.argv.slice(2);
const js = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../../public/liquid.js"), "utf8");
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: +W, height: +H } });
await p.emulateMedia({ reducedMotion: "reduce" }); // draw one still frame
await p.setContent(`<body style="margin:0"><canvas class="liquid" data-seed="${SEED}" data-start="${T}" style="width:100vw;height:100vh;display:block"></canvas><script>${js}</script></body>`);
await p.waitForTimeout(1200); await p.screenshot({ path: OUT }); await b.close(); console.log("wrote", OUT);
