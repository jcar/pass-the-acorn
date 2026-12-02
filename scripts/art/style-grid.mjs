import sharp from "sharp";
import path from "node:path";
const dir = process.argv[2], out = process.argv[3];
const styles = [["gouache","1 · Gouache picture book"],["pencil-wash","2 · Colored pencil & wash"],["lush-painterly","3 · Lush painterly"],["folk-print","4 · Folk relief print"],["ink-wash","5 · Ink line & watercolor"],["pastel-dream","6 · Chalk pastel dream"]];
for (const [subj, w, h] of [["hero", 450, 600], ["vignette", 450, 450]]) {
  const labelH = 56, gap = 20, cols = 3, rows = 2;
  const W = cols*w + (cols+1)*gap, H = rows*(h+labelH) + (rows+1)*gap;
  const comps = [];
  styles.forEach(([id, label], i) => {
    const x = gap + (i%cols)*(w+gap), y = gap + Math.floor(i/cols)*(h+labelH+gap);
    comps.push({ input: path.join(dir, `${id}--${subj}.jpg`), left: x, top: y, resize: true });
    comps.push({ input: Buffer.from(`<svg width="${w}" height="${labelH}" xmlns="http://www.w3.org/2000/svg"><text x="4" y="36" font-family="Georgia" font-size="26" fill="#f3ead8">${label.replace("&","&amp;")}</text></svg>`), left: x, top: y+h });
  });
  const resized = await Promise.all(comps.map(async c => c.resize ? { input: await sharp(c.input).resize(w, h, { fit: "cover" }).toBuffer(), left: c.left, top: c.top } : c));
  await sharp({ create: { width: W, height: H, channels: 3, background: "#1d1a16" } }).composite(resized).jpeg({ quality: 85 }).toFile(path.join(out, `styles-${subj}.jpg`));
}
console.log("ok");
