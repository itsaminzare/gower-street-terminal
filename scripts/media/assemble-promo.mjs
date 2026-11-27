// Assembles a promo video from record-tour.mjs output and promo-cards.mjs graphics. H.264, 25 fps.
//   wide: website hero → (crossfade) → app tour with lower-third captions → closing card      (1920x1080)
//   li:   hook card → hero + app tour framed in a 4:5 layout, captions below → closing card   (1080x1350)
// usage: node scripts/media/assemble-promo.mjs <recdir> <wide|li> <out.mp4>   (needs ffmpeg on PATH or FFMPEG=...)
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const [DIR, FMT, OUTF] = process.argv.slice(2);
const FF = process.env.FFMPEG || "ffmpeg";
const m = JSON.parse(fs.readFileSync(`${DIR}/marks.json`, "utf8"));
const G = `${DIR}/gfx-${FMT}`, X = 0.6, CLOSE = 4.5, OPEN = 3.4, FPS = 25;
const dA = +(m.heroEnd - m.heroStart).toFixed(2), dB = +(m.end - m.appStart).toFixed(2), dF = +(dA + dB - X).toFixed(2);
// captions on the combined footage timeline (they all fall in the app part)
const real = m.caps.filter((c) => c.text);
const caps = real.map((c, i) => {
  const st = dA - X + (c.t - m.appStart);
  const en = i + 1 < real.length ? dA - X + (real[i + 1].t - m.appStart) : dF - 0.3;
  return { i, st: +st.toFixed(2), dur: +(en - st - 0.05).toFixed(2) };
});
const [fw, fh, fy, cy] = FMT === "li" ? [1080, 810, 196, 1010] : [1920, 1080, 0, 1080 - 230];
const args = ["-hide_banner", "-loglevel", "error", "-y", "-i", path.join(DIR, m.file)];
let n = 1; const idx = {};
const input = (key, file, dur) => { args.push("-loop", "1", "-t", String(dur), "-i", file); idx[key] = n++; };
input("close", `${G}/close.png`, CLOSE);
if (FMT === "li") { input("open", `${G}/open.png`, OPEN); input("bg", `${G}/bg.png`, dF); }
caps.forEach((c) => input(`cap${c.i}`, `${G}/cap${c.i}.png`, c.dur));
const norm = `fps=${FPS},scale=${fw}:${fh}:flags=lanczos,setsar=1,format=yuv420p`;
const f = [
  `[0:v]trim=start=${m.heroStart}:duration=${dA},setpts=PTS-STARTPTS,${norm}[a]`,
  `[0:v]trim=start=${m.appStart}:duration=${dB},setpts=PTS-STARTPTS,${norm}[b]`,
  `[a][b]xfade=transition=fade:duration=${X}:offset=${(dA - X).toFixed(2)}[f0]`,
];
let cur = "f0";
if (FMT === "li") { f.push(`[${idx.bg}:v]fps=${FPS},setsar=1,format=yuv420p[bg]`, `[bg][f0]overlay=0:${fy}:shortest=1[m0]`); cur = "m0"; }
caps.forEach((c, k) => {
  f.push(`[${idx["cap" + c.i]}:v]fps=${FPS},format=rgba,fade=t=in:st=0:d=0.3:alpha=1,fade=t=out:st=${(c.dur - 0.3).toFixed(2)}:d=0.3:alpha=1,setpts=PTS-STARTPTS+${c.st}/TB[c${k}]`);
  f.push(`[${cur}][c${k}]overlay=0:${cy}:eof_action=pass[o${k}]`); cur = `o${k}`;
});
f.push(`[${cur}]format=yuv420p,fade=t=in:st=0:d=0.5,fade=t=out:st=${(dF - 0.5).toFixed(2)}:d=0.5[main]`);
f.push(`[${idx.close}:v]fps=${FPS},setsar=1,format=yuv420p,fade=t=in:st=0:d=0.6[cl]`);
if (FMT === "li") {
  f.push(`[${idx.open}:v]fps=${FPS},setsar=1,format=yuv420p,fade=t=in:st=0:d=0.5,fade=t=out:st=${OPEN - 0.4}:d=0.4[op]`, `[op][main][cl]concat=n=3:v=1:a=0[v]`);
} else f.push(`[main][cl]concat=n=2:v=1:a=0[v]`);
args.push("-filter_complex", f.join(";"), "-map", "[v]", "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-profile:v", "high", "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUTF);
execFileSync(FF, args, { stdio: "inherit" });
console.log("wrote", OUTF, "length", ((FMT === "li" ? OPEN : 0) + dF + CLOSE).toFixed(1), "s");
