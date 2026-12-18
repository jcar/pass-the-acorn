import { describe, expect, it } from "vitest";
import { PLACES, type Card, type Place } from "./data";
import {
  answerFor,
  captionFor,
  currentAnswer,
  firstAnswer,
  maxDepthFor,
  nextInLine,
  playReducer,
  ownQuestionFor,
  questionsFor,
  restDue,
  startHand,
  waiting,
  type Answer,
  type Seat,
  type Who,
} from "./play";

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

const kid: Seat = { id: "k", kind: "kid" };
const grownup: Seat = { id: "g", kind: "grownup" };
const two = [kid, grownup];

/** Plays a card all the way round, passing to the next in line each time. */
function playThrough(c: Card, p: Place, seats: Seat[], picker: string, rand: () => number): Answer[] {
  const answers = [firstAnswer(c, p, seats, picker, rand)];
  for (;;) {
    const left = waiting(c, p, seats, answers);
    const next = nextInLine(seats, left, answers[answers.length - 1].seat);
    if (!next) return answers;
    answers.push(answerFor(c, p, seats, next, answers[answers.length - 1].seat, picker));
  }
}

// ---------- The two-person game, exactly as it was before tables ----------

/** The two-person rules as they shipped before tables, kept here word for word as the reference. */
const legacy = {
  other: (w: Who): Who => (w === "kid" ? "grownup" : "kid"),
  natural: (p: Place): Who => (p.asker === "kid" ? "grownup" : "kid"),
  first(p: Place, rand: () => number): Who {
    if (p.asker === "kid") return "grownup";
    return rand() < 0.25 ? "grownup" : "kid";
  },
  turns(c: Card, p: Place, first: Who) {
    const natural = legacy.natural(p);
    const main = { answering: natural, asking: legacy.other(natural), prompt: c.prompt, swapped: false };
    if (c.swap === "none") return [main];
    const reworded = c.swap !== undefined && c.swap !== "same";
    const back = { answering: legacy.other(natural), asking: natural, prompt: reworded ? c.swap! : c.prompt, swapped: reworded };
    return first === natural ? [main, back] : [back, main];
  },
  caption(c: Card, p: Place, t: { answering: Who; asking: Who }, step: number, count: number, kidName: string) {
    const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
    const name = (w: Who) => (w === "kid" ? kidName : "the grown-up");
    if (c.kind === "boss") return `${cap(kidName)} is the boss.`;
    if (step === 0 && t.asking === "kid" && p.asker === "kid") return `${cap(kidName)} asks. The grown-up answers.`;
    if (step > 0) return `Now ${name(t.answering)}.`;
    if (count > 1) return `${cap(name(t.answering))} goes first.`;
    // The one line reworded since: a "You ask" card answered by one person used to say they "answer this one".
    if (c.kind === "ask" && c.swap === "none") return `${cap(name(t.answering))} asks the questions.`;
    return `${cap(name(t.answering))} answers this one.`;
  },
};

describe("one kid and one grown-up", () => {
  const kindOf = (id: string) => two.find((s) => s.id === id)!.kind;
  const called = (id: string) => (id === "k" ? "Maya" : "the grown-up");

  it("plays every card in the library exactly as before, whoever goes first", () => {
    let checked = 0;
    for (const p of PLACES) {
      for (const c of p.cards) {
        for (const r of [0.1, 0.9]) {
          const expected = legacy.turns(c, p, legacy.first(p, () => r));
          const got = playThrough(c, p, two, "k", () => r);
          expect(
            got.map((a) => ({ answering: kindOf(a.seat), asking: kindOf(a.asker), prompt: a.prompt, swapped: a.swapped })),
            `${c.id} with rand ${r}`,
          ).toEqual(expected);
          got.forEach((a, step) => {
            expect(captionFor(c, p, a, step, got.length, two, called, "k"), `${c.id} caption ${step}`).toBe(
              legacy.caption(c, p, expected[step], step, expected.length, "Maya"),
            );
          });
          checked++;
        }
      }
    }
    expect(checked).toBe(PLACES.reduce((n, p) => n + p.cards.length, 0) * 2);
  });

  it("ends the follow-ups with a whole sentence that names whoever answered", () => {
    expect(ownQuestionFor(card(), "Mom")).toBe("Then ask your own question about what Mom said.");
    expect(ownQuestionFor(card(), "the kid")).toBe("Then ask your own question about what the kid said.");
  });

  it("leaves that nudge off cards where the asker isn't asking as they go", () => {
    expect(ownQuestionFor(card({ kind: "boss", swap: "none" }), "Maya")).toBeNull();
    expect(ownQuestionFor(card({ kind: "ask", swap: "none" }), "Maya")).toBeNull();
    // A "You ask" card that both people answer is still a question with an answer to follow up on.
    expect(ownQuestionFor(card({ kind: "ask", swap: "What is a question you wish kids would ask you?" }), "Maya")).not.toBeNull();
  });

  it("says who asks, not who answers, on a card where the acorn holder makes up the questions", () => {
    const c = card({ kind: "ask", swap: "none", prompt: "Ask me three questions I have to answer honestly." });
    const [only, ...rest] = playThrough(c, place(), two, "k", () => 0.9);
    expect(rest).toEqual([]);
    expect(captionFor(c, place(), only, 0, 1, two, called, "k")).toBe("Maya asks the questions.");
  });

  it("offers the same questions as before", () => {
    const c = card();
    const [k, g] = playThrough(c, place(), two, "k", () => 0.9);
    expect(questionsFor(c, k, kindOf(k.asker) === "kid")).toEqual({ followUps: c.followUps, starters: false });
    expect(questionsFor(c, g, kindOf(g.asker) === "kid")).toEqual({ followUps: c.followUps, starters: true });
    const s = card({ swap: "What would you be if you could start over?" });
    const [, swapped] = playThrough(s, place(), two, "k", () => 0.9);
    expect(questionsFor(s, swapped, kindOf(swapped.asker) === "kid")).toEqual({ followUps: [], starters: true });
  });

  it("never hands a kid a Badger's Burrow question about their own childhood as written", () => {
    const burrow = PLACES.find((p) => p.asker === "kid")!;
    for (const c of burrow.cards) {
      const kidTurn = playThrough(c, burrow, two, "k", () => 0.5).find((a) => a.seat === "k");
      if (kidTurn && c.swap !== "same") expect(kidTurn.prompt, c.id).not.toBe(c.prompt);
    }
  });
});

// ---------- A bigger table ----------

describe("a table of two kids and two grown-ups", () => {
  const maya: Seat = { id: "maya", kind: "kid" };
  const mum: Seat = { id: "mum", kind: "grownup" };
  const sam: Seat = { id: "sam", kind: "kid" };
  const dad: Seat = { id: "dad", kind: "grownup" };
  const table = [maya, mum, sam, dad];

  it("lets everyone answer a two-way card, starting with the picker and going round", () => {
    const got = playThrough(card(), place(), table, "sam", () => 0.9);
    expect(got.map((a) => a.seat)).toEqual(["sam", "dad", "maya", "mum"]);
    // Whoever passed the acorn asks.
    expect(got.map((a) => a.asker)).toEqual(["maya", "sam", "dad", "maya"]);
  });

  it("starts with a grown-up about one card in four", () => {
    expect(firstAnswer(card(), place(), table, "sam", () => 0.1).seat).toBe("mum");
  });

  it('keeps a "none" card to the kids, with a grown-up always asking', () => {
    const c = card({ prompt: "What do I do that makes you mad?", swap: "none" });
    const got = playThrough(c, place(), table, "maya", () => 0.1);
    expect(got.map((a) => a.seat)).toEqual(["maya", "sam"]);
    for (const a of got) expect(table.find((s) => s.id === a.asker)!.kind, a.seat).toBe("grownup");
  });

  it("gives turned-round words to the other side, asked by the card's own side", () => {
    const c = card({ prompt: "What do you want to be when you grow up?", swap: "What would you be if you could start over?" });
    const got = playThrough(c, place(), table, "maya", () => 0.9);
    for (const a of got) {
      const kind = table.find((s) => s.id === a.seat)!.kind;
      const askerKind = table.find((s) => s.id === a.asker)!.kind;
      expect(a.prompt, a.seat).toBe(kind === "kid" ? c.prompt : c.swap);
      expect(askerKind, `${a.seat} is asked by ${a.asker}`).toBe(kind === "kid" ? "grownup" : "kid");
    }
  });

  it("at Badger's Burrow, has every grown-up tell it and every kid get the turned-round version", () => {
    const c = card({ id: "lore-01", prompt: "What was your favorite toy when you were little?", swap: "What is your favorite toy right now?" });
    const got = playThrough(c, lore, table, "maya", () => 0.9);
    expect(got[0]).toMatchObject({ seat: "mum", asker: "maya" });
    expect(got.filter((a) => a.prompt === c.prompt).map((a) => a.seat).sort()).toEqual(["dad", "mum"]);
    expect(got.filter((a) => a.prompt === c.swap).map((a) => a.seat).sort()).toEqual(["maya", "sam"]);
  });

  it("lets the acorn holder pass to anyone still to answer", () => {
    const c = card();
    const first = firstAnswer(c, place(), table, "maya", () => 0.9);
    const jump = answerFor(c, place(), table, dad, first.seat, "maya");
    expect(jump).toMatchObject({ seat: "dad", asker: "maya" });
    expect(waiting(c, place(), table, [first, jump]).map((s) => s.id)).toEqual(["mum", "sam"]);
  });

  it("says who's next by name", () => {
    const names: Record<string, string> = { maya: "Maya", mum: "Mum", sam: "Sam", dad: "Dad" };
    const c = card();
    const got = playThrough(c, place(), table, "sam", () => 0.9);
    const called = (id: string) => names[id];
    expect(captionFor(c, place(), got[0], 0, got.length, table, called, "sam")).toBe("Sam goes first.");
    expect(captionFor(c, place(), got[1], 1, got.length, table, called, "sam")).toBe("Now Dad.");
  });
});

describe("nextInLine", () => {
  const a: Seat = { id: "a", kind: "kid" };
  const b: Seat = { id: "b", kind: "grownup" };
  const c: Seat = { id: "c", kind: "kid" };
  it("goes round the table and wraps, skipping anyone who has answered", () => {
    expect(nextInLine([a, b, c], [a, c], "b")?.id).toBe("c");
    expect(nextInLine([a, b, c], [a], "c")?.id).toBe("a");
    expect(nextInLine([a, b, c], [], "c")).toBeNull();
  });
});

describe("maxDepthFor", () => {
  it("keeps the deepest cards out when a younger kid is at the table", () => {
    expect(maxDepthFor("13+", ["13+", "5-8"])).toBe(2);
    expect(maxDepthFor("13+", ["13+", "13+"])).toBe(3);
    expect(maxDepthFor("5-8", ["5-8", "13+"])).toBe(3);
  });
});

describe("playReducer", () => {
  it("picks, passes, and won't let anyone answer twice", () => {
    const c = card();
    let s = startHand([c]);
    expect(currentAnswer(s)).toBeNull();
    const first = firstAnswer(c, place(), two, "k", () => 0.9);
    s = playReducer(s, { type: "pick", card: c, first });
    expect(currentAnswer(s)?.seat).toBe("k");
    const next = answerFor(c, place(), two, grownup, "k", "k");
    s = playReducer(s, { type: "pass", next });
    expect(currentAnswer(s)?.seat).toBe("g");
    expect(playReducer(s, { type: "pass", next })).toBe(s);
  });

  it("starts fresh on a new deal", () => {
    const c = card();
    const s = playReducer(startHand([c]), { type: "pick", card: c, first: firstAnswer(c, place(), two, "k", () => 0.9) });
    expect(playReducer(s, { type: "deal", hand: [card({ id: "warmups-02" })] })).toEqual(startHand([card({ id: "warmups-02" })]));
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
