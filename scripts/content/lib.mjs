// Reads and writes content/prompts.json in its house layout: one card per line, so diffs stay readable.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const LIBRARY = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../content/prompts.json");
const s = JSON.stringify;
const obj = (o) => `{ ${Object.entries(o).map(([k, v]) => `${s(k)}: ${Array.isArray(v) ? `[${v.map(s).join(", ")}]` : s(v)}`).join(", ")} }`;

export function format(lib) {
  const { houseRules, categories, ...head } = lib;
  const out = ["{"];
  for (const [k, v] of Object.entries(head)) out.push(`  ${s(k)}: ${s(v)},`);
  out.push(`  "houseRules": [`, houseRules.map((r) => `    ${obj(r)}`).join(",\n"), "  ],", `  "categories": [`);
  out.push(
    categories
      .map(({ cards, ...c }) =>
        ["    {", ...Object.entries(c).map(([k, v]) => `      ${s(k)}: ${s(v)},`), `      "cards": [`, cards.map((card) => `        ${obj(card)}`).join(",\n"), "      ]", "    }"].join("\n"),
      )
      .join(",\n"),
  );
  out.push("  ]", "}");
  return out.join("\n") + "\n";
}

export const read = () => JSON.parse(readFileSync(LIBRARY, "utf8"));
export const write = (lib) => writeFileSync(LIBRARY, format(lib));
