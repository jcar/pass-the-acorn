// Publishes approved art from art/_raw/ into public/art/ as WebP at two sizes, and writes
// src/art.json (the manifest the app reads to know which images exist and at what widths).
//
//   npm run art:publish
//   npm run art:publish -- --only avatar-thistle,hero-goodnight
//       publish just these ids, keeping every other published image and manifest entry; use this on a
//       machine whose art/_raw/ doesn't hold every render, since a full publish rebuilds public/art/ from it
//
// What to publish is set in art/publish.json:
//   { "sources": [{ "dir": "world" }, { "dir": "cards-pro" }], "picks": { "hero-day": 2 } }
// Each id ships its v1 unless "picks" names another variant. Round art (badges, avatars) is
// cropped to its printed circle with a transparent outside so it sits on any background.
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { RAW, ROOT } from "./lib.mjs";

const OUT = path.join(ROOT, "public/art");
const config = JSON.parse(await readFile(path.join(ROOT, "art/publish.json"), "utf8"));

// Widths per kind of asset (clamped to the source width).
const KINDS = [
  { match: /^map$/, widths: [480, 768] },
  { match: /^hero-/, widths: [600, 896] },
  { match: /^badge-/, widths: [200, 400], round: true },
  { match: /^avatar-/, widths: [120, 240], round: true },
  { match: /./, widths: [480, 900] }, // card vignettes (shown at most 440px wide)
];

/** Finds the printed circle: the bounding box of everything that isn't paper. */
async function circleOf(file) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = (x, y) => (y * info.width + x) * 3;
  const corner = [0, 1, 2].map((c) => data[px(4, 4) + c]);
  let x0 = info.width, y0 = info.height, x1 = 0, y1 = 0;
  for (let y = 0; y < info.height; y += 2) {
    for (let x = 0; x < info.width; x += 2) {
      const i = px(x, y);
      const d = Math.abs(data[i] - corner[0]) + Math.abs(data[i + 1] - corner[1]) + Math.abs(data[i + 2] - corner[2]);
      if (d > 70) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  const r = Math.ceil(Math.max(x1 - x0, y1 - y0) / 2) + 3;
  const cx = Math.round((x0 + x1) / 2), cy = Math.round((y0 + y1) / 2);
  const left = Math.max(0, cx - r), top = Math.max(0, cy - r);
  const size = Math.min(2 * r, info.width - left, info.height - top);
  return { left, top, size };
}

async function publishOne(id, file) {
  const kind = KINDS.find((k) => k.match.test(id));
  let img = sharp(file);
  let width = (await img.metadata()).width;
  if (kind.round) {
    const { left, top, size } = await circleOf(file);
    const mask = Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}"/></svg>`);
    const cut = await sharp(file).extract({ left, top, width: size, height: size }).ensureAlpha()
      .composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
    img = sharp(cut);
    width = size;
  }
  const widths = [...new Set(kind.widths.map((w) => Math.min(w, width)))];
  for (const w of widths) {
    await img.clone().resize({ width: w }).webp({ quality: 80, alphaQuality: 90 }).toFile(path.join(OUT, `${id}-${w}.webp`));
  }
  const meta = await img.metadata();
  return { widths, ratio: +(meta.width / meta.height).toFixed(4) };
}

const only = parseArgs({ options: { only: { type: "string" } } }).values.only?.split(",");
const MANIFEST = path.join(ROOT, "src/art.json");
const manifest = only ? JSON.parse(await readFile(MANIFEST, "utf8")) : {};
if (!only) await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
for (const { dir } of config.sources) {
  const full = path.join(RAW, dir);
  if (!existsSync(full)) {
    console.warn(`  skip ${dir}: not rendered yet`);
    continue;
  }
  const files = (await readdir(full)).filter((f) => /--v\d+\.(png|jpg)$/.test(f));
  const ids = [...new Set(files.map((f) => f.split("--v")[0]))].filter((id) => !only || only.includes(id));
  for (const id of ids) {
    const v = config.picks?.[id] ?? 1;
    const file = files.find((f) => f.startsWith(`${id}--v${v}.`));
    if (!file) {
      console.warn(`  skip ${id}: no v${v}`);
      continue;
    }
    manifest[id] = await publishOne(id, path.join(full, file));
  }
  console.log(`  ✓ ${dir}: ${ids.length} images`);
}
const missing = only?.filter((id) => !(id in manifest)) ?? [];
if (missing.length) {
  console.error(`Not found in art/_raw/: ${missing.join(", ")}`);
  process.exitCode = 1;
}
await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
console.log(`${only ? `Published ${only.length} of` : "Published"} ${Object.keys(manifest).length} images to public/art/ and wrote src/art.json`);
