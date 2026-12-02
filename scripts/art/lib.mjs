// Shared helpers for the Gemini art pipeline. Runs locally only; never shipped.
import { GoogleGenAI } from "@google/genai";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export const ROOT = path.resolve(import.meta.dirname, "../..");
export const RAW = path.join(ROOT, "art/_raw");

// Override with ART_MODEL in .env; run `npm run art:models` to see what your key can use.
export const DEFAULT_MODEL = process.env.ART_MODEL || "gemini-3-pro-image";

export function client() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("GEMINI_API_KEY is not set. Put it in .env (git-ignored) or export it in your shell.");
    process.exit(1);
  }
  return new GoogleGenAI({ apiKey });
}

async function asInlinePart(file) {
  const ext = path.extname(file).toLowerCase();
  const mimeType = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
  return { inlineData: { mimeType, data: (await readFile(file)).toString("base64") } };
}

/**
 * Render one image. `refs` are local image paths passed as style/character references.
 * Returns the saved file path.
 */
export async function generateImage(ai, { prompt, refs = [], outFile, aspectRatio = "3:4", model = DEFAULT_MODEL, retries = 3 }) {
  const parts = [...(await Promise.all(refs.map(asInlinePart))), { text: prompt }];
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await ai.models.generateContent({
        model,
        contents: [{ role: "user", parts }],
        config: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio } },
      });
      const img = res.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
      if (!img) throw new Error(`No image returned (finish: ${res.candidates?.[0]?.finishReason ?? "unknown"})`);
      const ext = img.inlineData.mimeType?.includes("jpeg") ? ".jpg" : ".png";
      const file = outFile.replace(/\.(png|jpg)$/i, "") + ext;
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, Buffer.from(img.inlineData.data, "base64"));
      return file;
    } catch (err) {
      if (isBillingError(err)) throw err; // retrying won't help
      if (attempt >= retries) throw err;
      const wait = 2000 * attempt ** 2;
      console.warn(`  retry ${attempt} in ${wait / 1000}s: ${err.message}`);
      await new Promise((r) => setTimeout(r, wait));
    }
  }
}

/** True when the API refused because the account is out of credit (HTTP 402). */
export function isBillingError(err) {
  return err?.status === 402 || /"code":\s*402|prepayment credits are depleted/i.test(err?.message ?? "");
}

export const BILLING_HELP =
  "The Gemini account is out of prepaid credit. Add credit in AI Studio (https://ai.studio/projects), then rerun: finished images are skipped.";

/** Run async jobs with limited concurrency. */
export async function pool(items, limit, fn) {
  const results = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        results[idx] = await fn(items[idx], idx);
      }
    }),
  );
  return results;
}

/** Write a simple local contact sheet for reviewing a folder of images. */
export async function writeContactSheet(dir, title, entries) {
  const cards = entries
    .map(
      (e) => `<figure><img src="${path.basename(e.file)}" loading="lazy"><figcaption><b>${e.label}</b><br>${e.note ?? ""}</figcaption></figure>`,
    )
    .join("\n");
  const html = `<!doctype html><meta charset="utf-8"><title>${title}</title>
<style>body{font:15px/1.4 system-ui;margin:24px;background:#1d1a16;color:#f3ead8}
main{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:24px}
figure{margin:0;background:#2a251f;border-radius:12px;overflow:hidden}img{width:100%;display:block}
figcaption{padding:12px 14px;color:#cdbfa6}figcaption b{color:#f3ead8}</style>
<h1>${title}</h1><main>${cards}</main>`;
  const file = path.join(dir, "index.html");
  await writeFile(file, html);
  return file;
}
