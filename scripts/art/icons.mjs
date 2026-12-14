// Turns a rendered icon print into the site's icons, or previews every candidate.
//
//   npm run art:icons                          preview sheet of everything in art/_raw/icons/
//   npm run art:icons -- --pick icon-glow--v1  write the favicon and home-screen icons to public/
//
// A render is a square of ink printed on cream paper, so the paper margin is cropped off first.
// The home-screen icon is left square and opaque: iOS rounds the corners itself.
import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { RAW, ROOT } from "./lib.mjs";

const { values } = parseArgs({ options: { pick: { type: "string" }, inset: { type: "string", default: "0.03" } } });
const DIR = path.join(RAW, "icons");

/** The inked square inside the paper margin: rows and columns that are mostly not paper. */
export async function inkedSquare(file, inset = 0.03) {
  const N = 400;
  const { data, info } = await sharp(file).resize(N, N, { fit: "fill" }).raw().toBuffer({ resolveWithObject: true });
  const paper = [0, 1, 2].map((c) => data[(4 * N + 4) * info.channels + c]); // a pixel near the corner is paper
  const ink = (x, y) => {
    const i = (y * N + x) * info.channels;
    return Math.abs(data[i] - paper[0]) + Math.abs(data[i + 1] - paper[1]) + Math.abs(data[i + 2] - paper[2]) > 90;
  };
  // First and last line that is mostly ink. A pale shape inside the square (a speech bubble, say)
  // thins the ink in the middle lines, so only the outermost ones are used.
  const run = (frac) => {
    let lo = 0, hi = N - 1;
    while (lo < N && frac(lo) <= 0.55) lo++;
    while (hi > lo && frac(hi) <= 0.55) hi--;
    return [lo, hi];
  };
  const count = (fn) => { let n = 0; for (let k = 0; k < N; k++) if (fn(k)) n++; return n / N; };
  const [x0, x1] = run((x) => count((y) => ink(x, y)));
  const [y0, y1] = run((y) => count((x) => ink(x, y)));
  const meta = await sharp(file).metadata();
  const sx = meta.width / N, sy = meta.height / N;
  const side = Math.min((x1 - x0) * sx, (y1 - y0) * sy) * (1 - 2 * inset);
  const cx = ((x0 + x1) / 2) * sx, cy = ((y0 + y1) / 2) * sy;
  const size = Math.floor(side);
  return { left: Math.round(cx - size / 2), top: Math.round(cy - size / 2), width: size, height: size };
}

const cropped = async (file, inset) => sharp(await sharp(file).extract(await inkedSquare(file, inset)).toBuffer());

if (values.pick) {
  const file = path.join(DIR, `${values.pick}.jpg`);
  const img = await cropped(file, Number(values.inset));
  const out = path.join(ROOT, "public");
  await mkdir(out, { recursive: true });
  const png = (size) => img.clone().resize(size, size, { kernel: "lanczos3" }).png({ compressionLevel: 9 });
  await png(180).toFile(path.join(out, "apple-touch-icon.png")); // iPhone and iPad home screen
  await png(192).toFile(path.join(out, "icon-192.png"));
  await png(512).toFile(path.join(out, "icon-512.png"));
  // Browser tabs show the icon as it is, so the favicon gets its own rounded corners.
  for (const size of [32, 48]) {
    const r = Math.round(size * 0.2);
    const mask = Buffer.from(`<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${r}" ry="${r}"/></svg>`);
    const flat = await png(size).toBuffer();
    await sharp(flat).ensureAlpha().composite([{ input: mask, blend: "dest-in" }]).png({ compressionLevel: 9 }).toFile(path.join(out, `favicon-${size}.png`));
  }
  console.log(`Wrote icons from ${values.pick} to public/`);
} else {
  const files = (await readdir(DIR)).filter((f) => /--v\d+\.jpg$/.test(f)).sort();
  const B = 300, CW = 340, CH = 520, COLS = 4;
  const layers = [];
  let i = 0;
  for (const f of files) {
    const img = await cropped(path.join(DIR, f), Number(values.inset));
    const x = (i % COLS) * CW + 20, y = Math.floor(i / COLS) * CH + 20;
    const label = String.fromCharCode(65 + Math.floor(i / 2)) + ((i % 2) + 1);
    // the home-screen look: rounded square on a wallpaper-coloured strip
    const mask = Buffer.from(`<svg width="120" height="120"><rect width="120" height="120" rx="27" ry="27"/></svg>`);
    const home = await img.clone().resize(120, 120).ensureAlpha().composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
    layers.push({ input: await img.clone().resize(B, B).png().toBuffer(), left: x, top: y + 34 });
    layers.push({ input: Buffer.from(`<svg width="${B}" height="30"><text x="0" y="23" font-family="Helvetica" font-size="22" font-weight="700" fill="#2a2118">${label}  ${f.replace(/^icon-|\.jpg$/g, "").replace("--v", " ")}</text></svg>`), left: x, top: y });
    layers.push({ input: Buffer.from(`<svg width="${B}" height="140"><rect width="150" height="140" fill="#5b7f96"/><rect x="150" width="75" height="140" fill="#dfe3e8"/><rect x="225" width="75" height="140" fill="#26292e"/></svg>`), left: x, top: y + 34 + B + 6 });
    layers.push({ input: home, left: x + 15, top: y + 34 + B + 16 });
    for (const [k, dx] of [[0, 150], [1, 225]]) {
      layers.push({ input: await img.clone().resize(32, 32).png().toBuffer(), left: x + dx + 21, top: y + 34 + B + 26 });
      layers.push({ input: await img.clone().resize(16, 16).png().toBuffer(), left: x + dx + 29, top: y + 34 + B + 86 });
    }
    i++;
  }
  const sheet = path.join(RAW, "icons-preview.jpg");
  await sharp({ create: { width: COLS * CW + 20, height: Math.ceil(files.length / COLS) * CH + 20, channels: 3, background: "#f3ead3" } })
    .composite(layers).jpeg({ quality: 90 }).toFile(sheet);
  await writeFile(path.join(RAW, "icons-preview.txt"), files.map((f, k) => `${String.fromCharCode(65 + Math.floor(k / 2))}${(k % 2) + 1} ${f}`).join("\n") + "\n");
  console.log(`Preview: ${sheet}`);
}
