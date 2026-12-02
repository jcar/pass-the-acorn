// Lists the Gemini/Imagen models this API key can use for image generation.
import { client } from "./lib.mjs";

const ai = client();
const pager = await ai.models.list();
const rows = [];
for await (const m of pager) {
  const name = m.name.replace(/^models\//, "");
  if (/image|imagen/i.test(name)) rows.push(`${name.padEnd(42)} ${m.displayName ?? ""}`);
}
console.log(rows.length ? rows.join("\n") : "No image models found for this key.");
