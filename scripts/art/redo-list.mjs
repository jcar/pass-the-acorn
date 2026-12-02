// Prints the ids to re-render for a set, comma-separated: everything art:qa flagged plus the
// hand-picked ids in art/review/suspects.txt. Use it with --only:
//
//   npm run art:render -- cards --force --only $(node scripts/art/redo-list.mjs cards)
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { RAW, ROOT } from "./lib.mjs";

const set = process.argv[2] ?? "cards";
const ids = new Set();

const qaPath = path.join(RAW, set, "qa.json");
if (existsSync(qaPath)) {
  for (const [file, r] of Object.entries(JSON.parse(readFileSync(qaPath, "utf8")))) {
    if (r.hasText || r.defects?.length || r.offModel?.length) ids.add(file.split("--v")[0]);
  }
}
const suspects = path.join(ROOT, "art/review/suspects.txt");
if (existsSync(suspects)) {
  for (const line of readFileSync(suspects, "utf8").split("\n")) {
    const id = line.trim();
    if (id && !id.startsWith("#")) ids.add(id);
  }
}
console.error(`${ids.size} to redo`);
console.log([...ids].join(","));
