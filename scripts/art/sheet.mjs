// Compose a labeled review sheet from rendered images.
//   node scripts/art/sheet.mjs <out.jpg> <cols> <cellW> <cellH> <file:label> [file:label ...]
import sharp from "sharp";
const [out, cols, w, h, ...items] = process.argv.slice(2);
const C = +cols, W0 = +w, H0 = +h, gap = 16, lh = 44;
const rows = Math.ceil(items.length / C);
const W = C * W0 + (C + 1) * gap, H = rows * (H0 + lh) + (rows + 1) * gap;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const comps = [];
for (const [i, it] of items.entries()) {
  const [file, label = ""] = it.split(":");
  const x = gap + (i % C) * (W0 + gap), y = gap + Math.floor(i / C) * (H0 + lh + gap);
  comps.push({ input: await sharp(file).resize(W0, H0, { fit: "cover" }).toBuffer(), left: x, top: y });
  comps.push({ input: Buffer.from(`<svg width="${W0}" height="${lh}" xmlns="http://www.w3.org/2000/svg"><text x="2" y="30" font-family="Georgia" font-size="22" fill="#f3ead8">${esc(label)}</text></svg>`), left: x, top: y + H0 });
}
await sharp({ create: { width: W, height: H, channels: 3, background: "#1d1a16" } }).composite(comps).jpeg({ quality: 85 }).toFile(out);
console.log(out);
