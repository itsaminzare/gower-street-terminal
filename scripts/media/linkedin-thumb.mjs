// LinkedIn video thumbnail (1080x1350, 4:5): liquid green background, wordmark, hook, and a live app screenshot.
// usage: node scripts/media/linkedin-thumb.mjs <app-screenshot.png> <out.png>   (needs playwright-core and Chrome)
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const [SHOT, OUT] = process.argv.slice(2);
const ROOT = process.env.GST_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const LIQUID = fs.readFileSync(path.join(ROOT, "public/liquid.js"), "utf8");
const img = "data:image/png;base64," + fs.readFileSync(SHOT).toString("base64");
const html = `<!doctype html><html><head><link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700&family=JetBrains+Mono:wght@600&display=block" rel="stylesheet"><style>
*{margin:0;box-sizing:border-box} body{width:1080px;height:1350px;overflow:hidden;font-family:Inter,sans-serif;color:#fff;position:relative;background:#04130d}
canvas{position:absolute;inset:0;width:100%;height:100%} .shade{position:absolute;inset:0;background:linear-gradient(rgba(2,22,14,.5),rgba(2,22,14,.22) 45%,rgba(2,22,14,.6))}
.in{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.wm{font-weight:700;font-size:46px;letter-spacing:-.055em}
h1{font:700 66px/1.08 Inter;letter-spacing:-.04em;text-align:center;margin-top:44px;max-width:1000px;text-shadow:0 2px 30px rgba(2,22,14,.5)} h1 em{font-style:normal;color:#86efac}
.shot{position:relative;margin-top:48px;width:980px;height:612px;border-radius:22px;overflow:hidden;border:2px solid rgba(134,239,172,.45);box-shadow:0 40px 90px rgba(0,0,0,.5)}
.shot img{width:100%;height:100%;object-fit:cover;object-position:0 0}
.live{position:absolute;top:18px;right:18px;background:#e5484d;font:700 21px Inter;letter-spacing:2px;padding:8px 16px;border-radius:999px;display:flex;gap:9px;align-items:center}
.live i{width:11px;height:11px;border-radius:50%;background:#fff}
.play{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:140px;height:140px;border-radius:50%;background:rgba(4,19,13,.7);border:4px solid #fff;display:grid;place-items:center;box-shadow:0 10px 40px rgba(0,0,0,.5)}
.play b{width:0;height:0;border-left:46px solid #fff;border-top:29px solid transparent;border-bottom:29px solid transparent;margin-left:12px}
.tags{display:flex;gap:12px;margin-top:40px} .tags span{font:600 22px Inter;padding:11px 20px;border-radius:999px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.25)}
</style></head><body><canvas class="liquid" data-seed="9.7" data-start="55"></canvas><div class="shade"></div>
<div class="in"><div class="wm">gowerstreet</div>
<h1>When a tanker is hit in Hormuz,<br><em>what should a trader do?</em></h1>
<div class="shot"><img src="${img}"><div class="live"><i></i>LIVE</div><div class="play"><b></b></div></div>
<div class="tags"><span>Live tanker tracking</span><span>AI trade desk</span><span>Human approval</span></div></div>
<script>${LIQUID}</script></body></html>`;
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
await p.emulateMedia({ reducedMotion: "reduce" });
await p.setContent(html, { waitUntil: "networkidle" }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(900);
await p.screenshot({ path: OUT }); await b.close(); console.log("wrote", OUT);
