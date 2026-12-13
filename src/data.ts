import library from "../content/prompts.json";

export type Band = "5-8" | "9-12" | "13+";
export type Kind = "choice" | "guess" | "story" | "draw" | "act" | "starter" | "checkin" | "ask" | "boss";
/**
 * swap says what the second person answers once the acorn passes:
 * - left out, or "same": the same words work both ways round, so both answer the card as written
 * - "none": only one person answers (stories only a grown-up has, cards that would turn into criticism of the kid)
 * - any other text: the question turned round for the other person, in the same voice as the prompt
 * Prompts are written in the asker's voice: "you" is whoever answers and "I" is whoever asks.
 */
export type Swap = "none" | "same" | (string & {});
export type Card = { id: string; age: Band; depth: number; kind?: Kind; prompt: string; followUps: string[]; cue?: string; swap?: Swap };

/** Cards that aren't a plain question: the label printed on the card, and how to play it. */
export const KINDS: Record<Kind, { label: string; how: string }> = {
  choice: { label: "This or that", how: "Pick one, then say why." },
  guess: { label: "Guess first", how: "Guess their answer. Then hear the real one, and swap." },
  story: { label: "Tell the story", how: "Tell it from the start. Listener: add a detail you remember, or ask for more." },
  draw: { label: "Draw it", how: "Grab paper and something to draw with. Both of you draw." },
  act: { label: "Act it", how: "Show it with your face and body before you explain it." },
  starter: { label: "Finish this", how: "Say the first ending that comes to mind." },
  checkin: { label: "Check-in", how: "Give a quick answer first. The why can come after." },
  ask: { label: "You ask", how: "Whoever holds the acorn makes up the questions." },
  boss: { label: "You're the boss", how: "Grown-up: say what you see, copy what they do, and ask no questions." },
};
export type Place = {
  id: string;
  name: string;
  place: string;
  blurb: string;
  tip: string;
  asker?: "kid";
  cards: Card[];
};

export const PLACES = library.categories as Place[];
export const HOUSE_RULES = library.houseRules as { title: string; body: string }[];
export const BANDS: { id: Band; label: string }[] = [
  { id: "5-8", label: "5–8" },
  { id: "9-12", label: "9–12" },
  { id: "13+", label: "13+" },
];

/** Each place's signature ink, pulled from its palette in art/style.json. */
export const ACCENT: Record<string, string> = {
  warmups: "#c4442c",
  day: "#23807f",
  wonder: "#3f7ba3",
  remember: "#b97a1f",
  lore: "#9b4426",
  roots: "#7d5b34",
  feelings: "#6d559c",
  thanks: "#7c8f1f",
  friends: "#3b7d3a",
  screens: "#a8327e",
  big: "#2c3a76",
  future: "#c46f6a",
  "you-and-me": "#a5462b",
};

/**
 * Where each place's badge sits on the map backdrop, as % of its width and height.
 * Five rows of three, two, three, two, three. The lightest places are at the bottom of the
 * path and the deepest at the top.
 */
export const MAP_SPOTS: Record<string, { x: number; y: number }> = {
  warmups: { x: 25, y: 83.5 },
  day: { x: 50, y: 83.5 },
  wonder: { x: 75, y: 83.5 },
  screens: { x: 37.5, y: 67.5 },
  friends: { x: 62.5, y: 67.5 },
  remember: { x: 25, y: 50.7 },
  thanks: { x: 50, y: 50.7 },
  roots: { x: 75, y: 50.7 },
  feelings: { x: 37.5, y: 35.2 },
  lore: { x: 62.5, y: 35.2 },
  future: { x: 24.5, y: 19.5 },
  big: { x: 50, y: 19.5 },
  "you-and-me": { x: 75, y: 19.5 },
};

const YOUNGER: Record<Band, Band | null> = { "5-8": null, "9-12": "5-8", "13+": "9-12" };

/**
 * Deals three cards for a place. The age band filters the deck, with cards from one band
 * younger mixed in less often. Early in a sitting it leans toward light cards, later toward
 * deeper ones, but any depth can turn up. Cards already seen are rare until the deck runs dry.
 */
export function deal(
  place: Place,
  band: Band,
  seen: Set<string>,
  dealsSoFar: number,
  avoid: string[] = [],
  rand: () => number = Math.random,
): Card[] {
  const depthWeight = (d: number) =>
    dealsSoFar < 2 ? [1, 0.55, 0.25][d - 1] : dealsSoFar < 5 ? [1, 1, 0.6][d - 1] : [0.8, 1, 1][d - 1];
  const pool = place.cards
    .filter((c) => c.age === band || c.age === YOUNGER[band])
    .filter((c) => !avoid.includes(c.id))
    .map((c) => ({
      c,
      w: (c.age === band ? 1 : 0.35) * depthWeight(c.depth) * (seen.has(c.id) ? 0.04 : 1),
    }));
  const hand: Card[] = [];
  while (hand.length < 3 && pool.length) {
    const total = pool.reduce((n, p) => n + p.w, 0);
    let r = rand() * total;
    const i = pool.findIndex((p) => (r -= p.w) <= 0);
    hand.push(pool.splice(i < 0 ? pool.length - 1 : i, 1)[0].c);
  }
  return hand;
}

/** Who holds the acorn first: usually the kid, about one card in four the grown-up. */
export function firstAnswerer(place: Place, rand: () => number = Math.random): "kid" | "grownup" {
  if (place.asker === "kid") return "grownup";
  return rand() < 0.25 ? "grownup" : "kid";
}
