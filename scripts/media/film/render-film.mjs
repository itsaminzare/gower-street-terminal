// Renders film.html frame by frame (window.render(t)) and encodes an H.264 MP4. 4:5, 1080x1350.
// usage: node scripts/media/film/render-film.mjs <out.mp4> [fps=30] [from=0] [to=DURATION] [framesDir]
//        with TEST=1, writes a contact sheet of stills instead of a video
// needs playwright-core, Google Chrome and ffmpeg (FFMPEG=... or on PATH)
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
const HERE = process.env.FILM_DIR || path.dirname(fileURLToPath(import.meta.url));
const [OUT, FPS = 30, FROM = 0, TO, DIR] = process.argv.slice(2);
const FF = process.env.FFMPEG || "ffmpeg";
const frames = DIR || path.join(os.tmpdir(), "gst-film-frames");
fs.rmSync(frames, { recursive: true, force: true }); fs.mkdirSync(frames, { recursive: true });

const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist", "--force-device-scale-factor=1"] });
const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
const errs = []; p.on("pageerror", (e) => errs.push(String(e)));
await p.goto(pathToFileURL(path.join(HERE, "film.html")).href, { waitUntil: "networkidle" });
await p.evaluate(() => window.ready);
const dur = await p.evaluate(() => window.DURATION), end = TO != null ? +TO : dur;
const times = process.env.TEST ? (process.env.TEST_TIMES || "1.5,3,5,6.6,7.8,10.5,12,14,16,18,20.6,22.8,26,28").split(",").map(Number)
  : Array.from({ length: Math.round((end - +FROM) * +FPS) }, (_, i) => +FROM + i / +FPS);
let n = 0;
for (const t of times) {
  await p.evaluate((t) => window.render(t), t);
  await p.screenshot({ path: path.join(frames, `f${String(n++).padStart(5, "0")}.jpg`), type: "jpeg", quality: 94 });
  if (n % 150 === 0) console.log("frame", n, "of", times.length);
}
await b.close();
if (errs.length) console.log("page errors:", errs);
if (process.env.TEST) {
  execFileSync(FF, ["-hide_banner", "-loglevel", "error", "-y", "-i", path.join(frames, "f%05d.jpg"), "-vf", "scale=270:-1,tile=7x2", "-frames:v", "1", OUT], { stdio: "inherit" });
} else {
  execFileSync(FF, ["-hide_banner", "-loglevel", "error", "-y", "-framerate", String(FPS), "-i", path.join(frames, "f%05d.jpg"),
    "-vf", "scale=in_range=full:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-profile:v", "high", "-color_range", "tv", "-movflags", "+faststart", OUT], { stdio: "inherit" });
}
console.log("wrote", OUT, n, "frames");
