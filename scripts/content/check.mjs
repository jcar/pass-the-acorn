// Checks content/prompts.json against the library's rules. Run with `npm run content:check`; the deploy runs it
// too, so a card that breaks a rule stops the build instead of reaching families.
import { fileURLToPath } from "node:url";
import { read } from "./lib.mjs";

const BANDS = ["5-8", "9-12", "13+"];
const KINDS = ["choice", "guess", "story", "draw", "act", "starter", "checkin", "ask", "boss"];
const MAX_WORDS = 16;
// A follow-up that opens with one of these can usually be answered yes or no.
const YES_NO = /^(is|are|am|was|were|do|does|did|can|could|would|will|should|shall|have|has|had|may|might)\b/i;

const words = (s) => s.trim().split(/\s+/).length;

/** Every rule broken in the library, as "card-id: problem" lines. An empty list means it passes. */
export function checkLibrary(lib) {
  const problems = [];
  const ids = new Set();
  for (const place of lib.categories) {
    const needsSwap = place.asker === "kid";
    for (const card of place.cards) {
      const say = (msg) => problems.push(`${card.id}: ${msg}`);
      if (ids.has(card.id)) say("duplicate id");
      ids.add(card.id);
      if (!new RegExp(`^${place.id}-\\d{2,}$`).test(card.id)) say(`id should look like ${place.id}-NN`);
      if (!BANDS.includes(card.age)) say(`unknown age band "${card.age}"`);
      if (![1, 2, 3].includes(card.depth)) say(`depth should be 1, 2 or 3, not ${card.depth}`);
      if (card.kind !== undefined && !KINDS.includes(card.kind)) say(`unknown kind "${card.kind}"`);
      if (typeof card.prompt !== "string" || !card.prompt.trim()) say("missing prompt");
      else if (words(card.prompt) > MAX_WORDS) say(`prompt is ${words(card.prompt)} words; keep it to ${MAX_WORDS}`);

      const followUps = Array.isArray(card.followUps) ? card.followUps : [];
      if (followUps.length < 2) say("needs at least two follow-ups");
      if (followUps.length && followUps.every((f) => YES_NO.test(f))) say("needs a follow-up that can't be answered yes or no");

      if (card.cue !== undefined && (typeof card.cue !== "string" || !card.cue.trim())) say("cue is empty");

      if (card.swap === undefined) {
        if (needsSwap) say(`cards in ${place.id} need a swap: "same", "none" or the question turned round`);
      } else if (typeof card.swap !== "string" || !card.swap.trim()) {
        say("swap is empty");
      } else if (card.swap !== "none" && card.swap !== "same") {
        if (card.swap === card.prompt) say('swap repeats the prompt; use "same"');
        if (words(card.swap) > MAX_WORDS) say(`swap is ${words(card.swap)} words; keep it to ${MAX_WORDS}`);
      }
      if (card.kind === "boss" && card.swap !== "none") say('"You\'re the boss" cards are the kid\'s alone; set swap to "none"');
    }
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = checkLibrary(read());
  if (problems.length) {
    console.error(`${problems.length} card problem${problems.length === 1 ? "" : "s"}:\n` + problems.map((p) => `  ${p}`).join("\n"));
    process.exit(1);
  }
  console.log("Cards check out.");
}
