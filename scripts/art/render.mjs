// Renders a set of art jobs defined in art/sets/<set>.json using the style guide in art/style.json.
//
//   npm run art:render -- cast                 render every job not yet rendered
//   npm run art:render -- cast --only hazel    just these ids (comma-separated)
//   npm run art:render -- cast --n 3           3 variations per job to choose from
//   npm run art:render -- cast --force         re-render even if output exists
//   npm run art:render -- cards --model gemini-3.1-flash-image --out cards-nb2
//                                              try another model, saving to art/_raw/cards-nb2/
//
// Set file shape:
//   { aspectRatio, inks?, place?, template: "...{field}...", refs?: [...],
//     jobs: [{ id, <fields used by template>, place?, cast?: ["hazel"], refs?: [...], aspectRatio? }] }
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { BILLING_HELP, client, DEFAULT_MODEL, generateImage, isBillingError, pool, RAW, ROOT, writeContactSheet } from "./lib.mjs";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    only: { type: "string" },
    n: { type: "string", default: "1" },
    force: { type: "boolean", default: false },
    concurrency: { type: "string", default: "3" },
    model: { type: "string", default: DEFAULT_MODEL },
    out: { type: "string" },
  },
});
const setName = positionals[0];
if (!setName) {
  console.error("Usage: npm run art:render -- <set> [--only a,b] [--n 2] [--force]");
  process.exit(1);
}

const readJson = async (p) => JSON.parse(await readFile(path.join(ROOT, p), "utf8"));
const style = await readJson("art/style.json");
const set = await readJson(`art/sets/${setName}.json`);
const variants = Number(values.n);
const only = values.only?.split(",");

export function buildPrompt(job) {
  const fill = (tpl) => tpl.replace(/\{(\w+)\}/g, (_, k) => job[k] ?? `{${k}}`);
  const placeKey = job.place ?? set.place;
  const place = placeKey ? style.places[placeKey] : null;
  const inks = job.inks ?? place?.inks ?? set.inks ?? style.defaultInks;
  const scene = fill(job.template ?? set.template);
  const where = place && set.includeSetting !== false ? `\nSetting: ${place.place}, ${place.setting}.` : "";
  const refNote = job.cast?.length
    ? `\nReference images: the first ${style.refs.length} attached images show the art style only (ignore their content). The remaining attached images are character sheets for ${job.cast.join(", ")}; match each character's markings, clothing, colors and proportions exactly. Each character appears once and keeps their own species and clothing; never swap or mix them.\n${job.cast.map((c) => style.cast?.[c]).filter(Boolean).join("\n")}`
    : `\nReference images: the attached images show the art style only; ignore their content.`;
  return `${scene}${where}\n\nArt style: ${style.base} Ink palette: ${inks}, on cream paper.\n${style.rules}${refNote}`;
}

function refsFor(job) {
  const castRefs = (job.cast ?? [])
    .map((id) => `art/refs/cast/${id}.jpg`)
    .filter((p) => existsSync(path.join(ROOT, p)));
  return [...style.refs, ...(set.refs ?? []), ...castRefs, ...(job.refs ?? [])].map((p) => path.join(ROOT, p));
}

const outDir = path.join(RAW, values.out ?? setName);
const existing = existsSync(outDir) ? await readdir(outDir) : [];
const jobs = set.jobs
  .filter((j) => !only || only.includes(j.id))
  .flatMap((job) =>
    Array.from({ length: variants }, (_, i) => ({ job, v: i + 1 })).filter(
      ({ job, v }) => values.force || !existing.some((f) => f.startsWith(`${job.id}--v${v}.`)),
    ),
  );

console.log(`Set "${setName}": ${jobs.length} renders with ${values.model}`);
if (jobs.length) {
  const ai = client();
  let done = 0;
  let outOfCredit = false;
  await pool(jobs, Number(values.concurrency), async ({ job, v }) => {
    if (outOfCredit) return;
    try {
      const file = await generateImage(ai, {
        prompt: buildPrompt(job),
        refs: refsFor(job),
        aspectRatio: job.aspectRatio ?? set.aspectRatio ?? "1:1",
        model: values.model,
        outFile: path.join(outDir, `${job.id}--v${v}.png`),
      });
      console.log(`  ✓ [${++done}/${jobs.length}] ${path.basename(file)}`);
    } catch (err) {
      if (isBillingError(err)) {
        if (!outOfCredit) console.error(`\n${BILLING_HELP}\n`);
        outOfCredit = true;
        return;
      }
      console.error(`  ✗ ${job.id} v${v}: ${err.message}`);
    }
  });
  if (outOfCredit) process.exitCode = 1;
}

// Contact sheet of everything rendered for this set so far.
const files = (await readdir(outDir)).filter((f) => /\.(png|jpg)$/.test(f)).sort();
const sheet = await writeContactSheet(
  outDir,
  `Pass the Acorn: ${values.out ?? setName}`,
  files.map((f) => ({ file: path.join(outDir, f), label: f.replace(/\.(png|jpg)$/, "") })),
);
console.log(`Contact sheet: ${sheet}`);
