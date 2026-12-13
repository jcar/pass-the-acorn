import { describe, expect, it } from "vitest";
import { deal, firstAnswerer, PLACES } from "./data";

/** A small seeded generator, so a failing deal can be replayed. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const feelings = PLACES.find((p) => p.id === "feelings")!;
const lore = PLACES.find((p) => p.id === "lore")!;

describe("deal", () => {
  it("deals three different cards", () => {
    const hand = deal(feelings, "9-12", new Set(), 0, [], seeded(1));
    expect(hand).toHaveLength(3);
    expect(new Set(hand.map((c) => c.id)).size).toBe(3);
  });

  it("never deals a card meant for older kids", () => {
    const rand = seeded(2);
    for (let i = 0; i < 200; i++) {
      for (const c of deal(feelings, "5-8", new Set(), i, [], rand)) expect(c.age).toBe("5-8");
      for (const c of deal(feelings, "9-12", new Set(), i, [], rand)) expect(["5-8", "9-12"]).toContain(c.age);
    }
  });

  it("mixes in cards from one band younger, but less often", () => {
    const rand = seeded(3);
    const ages = Array.from({ length: 300 }, (_, i) => deal(feelings, "13+", new Set(), i, [], rand)).flat().map((c) => c.age);
    const younger = ages.filter((a) => a === "9-12").length;
    expect(younger).toBeGreaterThan(0);
    expect(younger).toBeLessThan(ages.length / 2);
    expect(ages).not.toContain("5-8");
  });

  it("leaves out the cards it was asked to avoid", () => {
    const avoid = feelings.cards.filter((c) => c.age === "5-8").slice(0, 10).map((c) => c.id);
    const rand = seeded(4);
    for (let i = 0; i < 50; i++) for (const c of deal(feelings, "5-8", new Set(), i, avoid, rand)) expect(avoid).not.toContain(c.id);
  });

  it("rarely repeats a card that's been seen while unseen ones are left", () => {
    const seen = new Set(feelings.cards.filter((c) => c.age === "9-12").slice(0, 9).map((c) => c.id));
    const rand = seeded(5);
    const dealt = Array.from({ length: 200 }, (_, i) => deal(feelings, "9-12", seen, i, [], rand)).flat();
    const repeats = dealt.filter((c) => seen.has(c.id)).length;
    expect(repeats / dealt.length).toBeLessThan(0.05);
  });

  it("leans light early in a sitting and deeper later", () => {
    const rand = seeded(6);
    const meanDepth = (dealsSoFar: number) => {
      const cards = Array.from({ length: 400 }, () => deal(feelings, "13+", new Set(), dealsSoFar, [], rand)).flat();
      return cards.reduce((n, c) => n + c.depth, 0) / cards.length;
    };
    expect(meanDepth(0)).toBeLessThan(meanDepth(8));
  });
});

describe("firstAnswerer", () => {
  it("always starts with the grown-up at Badger's Burrow", () => {
    expect(firstAnswerer(lore, () => 0.99)).toBe("grownup");
  });

  it("lets the grown-up go first about one card in four elsewhere", () => {
    expect(firstAnswerer(feelings, () => 0.2)).toBe("grownup");
    expect(firstAnswerer(feelings, () => 0.3)).toBe("kid");
  });
});
