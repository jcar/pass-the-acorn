import { describe, expect, it } from "vitest";
import { PLACES, type Card, type Place } from "./data";
import { captionFor, currentTurn, isLastTurn, playReducer, questionsFor, restDue, startHand, turnsFor } from "./play";

const place = (over: Partial<Place> = {}): Place => ({ id: "warmups", name: "Warm-ups", place: "Mushroom Fair", blurb: "", tip: "", cards: [], ...over });
const lore = place({ id: "lore", name: "Family lore", place: "Badger's Burrow", asker: "kid" });
const card = (over: Partial<Card> = {}): Card => ({
  id: "warmups-01",
  age: "5-8",
  depth: 1,
  prompt: "What would you name a pet dragon?",
  followUps: ["Where would it sleep?", "What would it eat?"],
  ...over,
});

describe("turnsFor", () => {
  it("gives a two-way card to both, kid first by default", () => {
    const turns = turnsFor(card(), place(), "kid");
    expect(turns.map((t) => [t.answering, t.asking, t.swapped])).toEqual([
      ["kid", "grownup", false],
      ["grownup", "kid", false],
    ]);
    expect(turns.every((t) => t.prompt === card().prompt)).toBe(true);
  });

  it("lets the grown-up go first on a two-way card", () => {
    expect(turnsFor(card(), place(), "grownup").map((t) => t.answering)).toEqual(["grownup", "kid"]);
  });

  it('treats "same" exactly like no swap', () => {
    expect(turnsFor(card({ swap: "same" }), place(), "grownup")).toEqual(turnsFor(card(), place(), "grownup"));
  });

  it('gives a "none" card to the person it was written for, whoever was meant to go first', () => {
    const turns = turnsFor(card({ swap: "none" }), place(), "grownup");
    expect(turns).toHaveLength(1);
    expect(turns[0]).toMatchObject({ answering: "kid", asking: "grownup", prompt: card().prompt });
  });

  it("gives the turned-round words to the other person, in either order", () => {
    const c = card({ prompt: "What do you want to be when you grow up?", swap: "What would you be if you could start over?" });
    const kidFirst = turnsFor(c, place(), "kid");
    expect(kidFirst.map((t) => [t.answering, t.prompt, t.swapped])).toEqual([
      ["kid", c.prompt, false],
      ["grownup", c.swap, true],
    ]);
    const grownupFirst = turnsFor(c, place(), "grownup");
    expect(grownupFirst.map((t) => [t.answering, t.prompt])).toEqual([
      ["grownup", c.swap],
      ["kid", c.prompt],
    ]);
  });

  it("writes Badger's Burrow cards for the grown-up, with the kid asking", () => {
    const c = card({ id: "lore-01", prompt: "What was your favorite toy when you were little?", swap: "What is your favorite toy right now?" });
    const [first, second] = turnsFor(c, lore, "grownup");
    expect(first).toMatchObject({ answering: "grownup", asking: "kid", prompt: c.prompt });
    expect(second).toMatchObject({ answering: "kid", asking: "grownup", prompt: c.swap, swapped: true });
  });

  it("never hands a kid a Badger's Burrow question about their own childhood as written", () => {
    const burrow = PLACES.find((p) => p.asker === "kid")!;
    for (const c of burrow.cards) {
      const kidTurn = turnsFor(c, burrow, "grownup").find((t) => t.answering === "kid");
      if (kidTurn && c.swap !== "same") expect(kidTurn.prompt, c.id).not.toBe(c.prompt);
    }
  });
});

describe("questionsFor", () => {
  const [kidAnswers, grownupAnswers] = turnsFor(card(), place(), "kid");

  it("gives the grown-up the card's follow-ups and no starters", () => {
    expect(questionsFor(card(), kidAnswers)).toEqual({ followUps: card().followUps, starters: false });
  });

  it("gives an asking kid the starters as well as the follow-ups", () => {
    expect(questionsFor(card(), grownupAnswers)).toEqual({ followUps: card().followUps, starters: true });
  });

  it("drops the follow-ups on a turned-round question, and offers starters instead", () => {
    const c = card({ swap: "What would you be if you could start over?" });
    const swapped = turnsFor(c, place(), "kid")[1];
    expect(questionsFor(c, swapped)).toEqual({ followUps: [], starters: true });
  });
});

describe("playReducer", () => {
  it("picks, passes the acorn once, then stays on the last turn", () => {
    const c = card();
    let s = startHand([c]);
    expect(currentTurn(s)).toBeNull();
    s = playReducer(s, { type: "pick", card: c, turns: turnsFor(c, place(), "kid") });
    expect(currentTurn(s)?.answering).toBe("kid");
    expect(isLastTurn(s)).toBe(false);
    s = playReducer(s, { type: "passAcorn" });
    expect(currentTurn(s)?.answering).toBe("grownup");
    expect(isLastTurn(s)).toBe(true);
    expect(playReducer(s, { type: "passAcorn" })).toBe(s);
  });

  it("starts fresh on a new deal", () => {
    const c = card();
    const s = playReducer(startHand([c]), { type: "pick", card: c, turns: turnsFor(c, place(), "kid") });
    expect(playReducer(s, { type: "deal", hand: [card({ id: "warmups-02" })] })).toEqual(startHand([card({ id: "warmups-02" })]));
  });
});

describe("captionFor", () => {
  it("says who goes first, then who's next", () => {
    const c = card();
    const turns = turnsFor(c, place(), "kid");
    expect(captionFor(c, place(), turns[0], 0, 2, "Maya")).toBe("Maya goes first.");
    expect(captionFor(c, place(), turns[1], 1, 2, "Maya")).toBe("Now the grown-up.");
  });

  it("says the kid asks at Badger's Burrow", () => {
    const c = card({ id: "lore-02", swap: "none" });
    const [t] = turnsFor(c, lore, "grownup");
    expect(captionFor(c, lore, t, 0, 1, "the kid")).toBe("The kid asks. The grown-up answers.");
  });

  it("says a one-answer card is just theirs", () => {
    const c = card({ swap: "none" });
    expect(captionFor(c, place(), turnsFor(c, place(), "kid")[0], 0, 1, "Maya")).toBe("Maya answers this one.");
  });
});

describe("restDue", () => {
  it("offers a rest after four cards, then every two", () => {
    let offeredAt: number | null = null;
    const offers: number[] = [];
    for (let done = 1; done <= 9; done++) {
      if (restDue(done, offeredAt)) {
        offers.push(done);
        offeredAt = done;
      }
    }
    expect(offers).toEqual([4, 6, 8]);
  });
});
