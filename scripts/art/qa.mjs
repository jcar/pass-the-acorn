// Automatic first-pass check of rendered art, run before human review.
// Flags stray lettering (the most common failure), obvious defects, and characters drawn off-model.
//
//   npm run art:qa -- world            check every image in art/_raw/world/
//   npm run art:qa -- world --only map  just files starting with these ids
//   npm run art:qa -- world --force     re-check images already checked
//
// Images already checked (and unchanged since) are skipped, so an interrupted run resumes.
// Writes art/_raw/<set>/qa.json and prints the flagged files.
import { existsSync } from "node:fs";
import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { BILLING_HELP, client, isBillingError, pool, RAW } from "./lib.mjs";

const QA_MODEL = process.env.QA_MODEL || "gemini-flash-latest";
const { values, positionals } = parseArgs({ allowPositionals: true, options: { only: { type: "string" }, force: { type: "boolean", default: false } } });
const dir = path.join(RAW, positionals[0] ?? "");
if (!positionals[0] || !existsSync(dir)) {
  console.error("Usage: npm run art:qa -- <set> [--only a,b]");
  process.exit(1);
}
const only = values.only?.split(",");
const files = (await readdir(dir))
  .filter((f) => /\.(png|jpg)$/.test(f))
  .filter((f) => !only || only.some((id) => f.startsWith(`${id}--`)));

// If the folder matches a render set, check each image's cast against its character sheet notes.
const setPath = path.join(import.meta.dirname, "../../art/sets", `${positionals[0]}.json`);
const jobs = existsSync(setPath) ? Object.fromEntries(JSON.parse(await readFile(setPath, "utf8")).jobs.map((j) => [j.id, j])) : {};
const CAST = {
  hazel: "Hazel: young red squirrel, russet-red fur, mustard-yellow neckerchief",
  bramble: "Bramble: badger, black-and-white striped face, grey body, green waistcoat",
  fern: "Fern: teenage red fox, russet fur, blue-and-mustard striped sweater",
  pip: "Pip: tiny grey-brown mouse, rust-red pompom cap",
  olwen: "Olwen: elderly brown owl, round spectacles, mustard shawl",
};

const schema = {
  type: "object",
  properties: {
    offModel: { type: "array", items: { type: "string" }, description: "Expected characters that are missing, duplicated, or drawn with clearly wrong species, fur colour or clothing; empty if all match" },
    hasText: { type: "boolean", description: "Any letters, words, numbers, signage, labels or signature-like marks anywhere" },
    textFound: { type: "string", description: "What the text says, or empty" },
    defects: { type: "array", items: { type: "string" }, description: "Clear visual defects only: extra or missing limbs, fused characters, mangled faces, obvious 3D/photographic rendering breaking the printed look" },
  },
  required: ["hasText", "textFound", "defects", "offModel"],
};

const ai = client();
const qaPath = path.join(dir, "qa.json");
const results = existsSync(qaPath) ? JSON.parse(await readFile(qaPath, "utf8")) : {};

function prompt(f) {
  const cast = jobs[f.split("--v")[0]]?.cast ?? [];
  const castNote = cast.length
    ? ` The image should show these characters, each exactly once: ${cast.map((c) => CAST[c]).join("; ")}. Report in offModel any that are missing, duplicated, or clearly drawn with the wrong species, fur colour or clothing. Small extra background animals are fine.`
    : " Leave offModel empty.";
  return `You are checking an illustration for a children's picture book that must contain no text at all. Look carefully, including small signs, banners, book spines, jars and borders. Report any text and any clear visual defects. Be strict about text and lenient about artistic stylization.${castNote}`;
}

let outOfCredit = false;
let checked = 0;
let failed = 0;
const save = () => writeFile(qaPath, JSON.stringify(results, null, 2));
await pool(files, 4, async (f) => {
  if (outOfCredit) return;
  const mtime = (await stat(path.join(dir, f))).mtimeMs;
  if (!values.force && results[f]?.mtime === mtime) return; // already checked this exact file
  const data = (await readFile(path.join(dir, f))).toString("base64");
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await ai.models.generateContent({
        model: QA_MODEL,
        contents: [
          {
            role: "user",
            parts: [
              { inlineData: { mimeType: f.endsWith(".png") ? "image/png" : "image/jpeg", data } },
              { text: prompt(f) },
            ],
          },
        ],
        config: { responseMimeType: "application/json", responseSchema: schema },
      });
      results[f] = { ...JSON.parse(res.text), mtime };
      if (++checked % 20 === 0) await save();
      return;
    } catch (err) {
      if (isBillingError(err)) {
        outOfCredit = true;
        return;
      }
      if (attempt >= 4) {
        failed++;
        console.error(`  ? ${f}: not checked (${err.message})`);
        return;
      }
      await new Promise((r) => setTimeout(r, 2000 * attempt ** 2));
    }
  }
});
if (outOfCredit) {
  console.error(BILLING_HELP);
  process.exitCode = 1;
}
if (failed) console.error(`${failed} images could not be checked; rerun to retry them.`);

await save();
const flagged = files.filter((f) => results[f]?.hasText || results[f]?.defects?.length || results[f]?.offModel?.length);
console.log(`Checked ${files.filter((f) => results[f]).length} of ${files.length} images with ${QA_MODEL}. Flagged ${flagged.length}:`);
for (const f of flagged) {
  const r = results[f];
  console.log(
    `  ✗ ${f}${r.hasText ? `  text: "${r.textFound}"` : ""}${r.defects.length ? `  defects: ${r.defects.join("; ")}` : ""}${r.offModel?.length ? `  off-model: ${r.offModel.join("; ")}` : ""}`,
  );
}
