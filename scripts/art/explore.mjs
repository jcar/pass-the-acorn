// Renders each candidate style against the same subjects so they can be compared side by side.
// Usage: npm run art:explore [-- --styles gouache,folk-print] [--subjects hero]
import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { client, generateImage, pool, RAW, ROOT, writeContactSheet, DEFAULT_MODEL } from "./lib.mjs";

const { values } = parseArgs({ options: { styles: { type: "string" }, subjects: { type: "string" } } });
const cfg = JSON.parse(await readFile(path.join(ROOT, "art/explorations.json"), "utf8"));
const pick = (list, csv) => (csv ? list.filter((x) => csv.split(",").includes(x.id)) : list);
const styles = pick(cfg.styles, values.styles);
const subjects = pick(cfg.subjects, values.subjects);

const outDir = path.join(RAW, "explorations");
const jobs = styles.flatMap((style) => subjects.map((subject) => ({ style, subject })));
console.log(`Rendering ${jobs.length} images with ${DEFAULT_MODEL} → ${path.relative(ROOT, outDir)}/`);

const ai = client();
const done = await pool(jobs, 3, async ({ style, subject }) => {
  const outFile = path.join(outDir, `${style.id}--${subject.id}.png`);
  try {
    const file = await generateImage(ai, {
      prompt: `${subject.prompt}\n\nArt style: ${style.prompt}`,
      aspectRatio: subject.aspectRatio,
      outFile,
    });
    console.log(`  ✓ ${path.basename(file)}`);
    return { file, label: style.label, note: subject.id };
  } catch (err) {
    console.error(`  ✗ ${style.id}--${subject.id}: ${err.message}`);
    return null;
  }
});

const sheet = await writeContactSheet(outDir, "Pass the Acorn: style explorations", done.filter(Boolean));
console.log(`\nContact sheet: ${sheet}`);
