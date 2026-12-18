// The rules of a card in play, kept apart from the screen so they can be tested without a browser.
// Everything random (the deal, who goes first) is passed in, so a reducer step is always the same given its inputs.
//
// A card is answered by everyone at the table who can answer it, one at a time. Whoever holds the acorn answers;
// whoever passed it to them asks the follow-ups. With one kid and one grown-up this is exactly the old game:
// one answers, the acorn passes, the other answers.
import type { Band, Card, Place } from "./data";

export type Who = "kid" | "grownup";
export const other = (w: Who): Who => (w === "kid" ? "grownup" : "kid");

/** All the game needs to know about someone at the table. */
export type Seat = { id: string; kind: Who };

/** One answer to a card: who holds the acorn, the words they answer, and who asks them. */
export type Answer = { seat: string; prompt: string; swapped: boolean; asker: string };

/** Who each card is written for: the grown-up at Badger's Burrow, the kid everywhere else. */
export const naturalAnswerer = (place: Place): Who => (place.asker === "kid" ? "grownup" : "kid");

/** A card whose words only work one way round, so the swap rewords it or keeps it to one side. */
const oneWay = (card: Card) => card.swap !== undefined && card.swap !== "same";

/** "none" cards are only for the people they were written for. */
export const canAnswer = (card: Card, place: Place, kind: Who) => card.swap !== "none" || kind === naturalAnswerer(place);

/** The words for someone of this kind: the card's own, or its swap when it's turned round for them. */
export function promptFor(card: Card, place: Place, kind: Who): { prompt: string; swapped: boolean } {
  if (kind === naturalAnswerer(place) || !oneWay(card) || card.swap === "none") return { prompt: card.prompt, swapped: false };
  return { prompt: card.swap!, swapped: true };
}

/**
 * Who asks. Usually whoever passed the acorn, or the picker for the first answer. But a one-way card's words
 * assume who's asking: the card's own words are asked by the other side ("What do I do that makes you mad?" is
 * a grown-up asking a kid, never a sibling asking a sibling), and turned-round words by the card's own side.
 */
export function chooseAsker(card: Card, place: Place, seats: Seat[], holder: Seat, swapped: boolean, passedBy: string | null, picker: string): string {
  const natural = naturalAnswerer(place);
  const need = oneWay(card) ? (swapped ? natural : other(natural)) : null;
  const ok = (s: Seat | undefined): s is Seat => !!s && s.id !== holder.id && (!need || s.kind === need);
  for (const id of [passedBy, picker]) {
    const s = seats.find((x) => x.id === id);
    if (ok(s)) return s.id;
  }
  return (seats.find(ok) ?? seats.find((s) => s.id !== holder.id) ?? holder).id;
}

export function answerFor(card: Card, place: Place, seats: Seat[], holder: Seat, passedBy: string | null, picker: string): Answer {
  const { prompt, swapped } = promptFor(card, place, holder.kind);
  return { seat: holder.id, prompt, swapped, asker: chooseAsker(card, place, seats, holder, swapped, passedBy, picker) };
}

/**
 * Who answers first. At Badger's Burrow, a grown-up: they tell it, the kid asks. Elsewhere it's the picker,
 * except about one card in four when a grown-up goes first.
 */
export function firstAnswer(card: Card, place: Place, seats: Seat[], picker: string, rand: () => number = Math.random): Answer {
  const able = seats.filter((s) => canAnswer(card, place, s.kind));
  const grownup = able.find((s) => s.kind === "grownup");
  const kid = able.find((s) => s.id === picker) ?? able.find((s) => s.kind === "kid");
  let first: Seat | undefined;
  if (place.asker === "kid") first = grownup ?? kid;
  else first = rand() < 0.25 && grownup ? grownup : (kid ?? grownup);
  return answerFor(card, place, seats, first ?? seats[0], null, picker);
}

/** Everyone who can answer this card and hasn't yet, in seat order. */
export function waiting(card: Card, place: Place, seats: Seat[], answers: Answer[]): Seat[] {
  return seats.filter((s) => canAnswer(card, place, s.kind) && !answers.some((a) => a.seat === s.id));
}

/** Where "Pass the acorn" sends it: the next person round the table, after whoever holds it now, who still has to answer. */
export function nextInLine(seats: Seat[], left: Seat[], holder: string): Seat | null {
  if (!left.length) return null;
  const at = seats.findIndex((s) => s.id === holder);
  for (let i = 1; i <= seats.length; i++) {
    const s = seats[(at + i) % seats.length];
    if (left.some((l) => l.id === s.id)) return s;
  }
  return left[0];
}

// ---------- Questions for the asker ----------

/** The kid's question starters: short enough to remember, and each has a picture for kids who can't read yet. */
export const STARTERS = [
  { id: "why", text: "Why?" },
  { id: "next", text: "What happened next?" },
  { id: "feel", text: "How did it feel?" },
  { id: "who", text: "Who was there?" },
  { id: "more", text: "Tell me more!" },
] as const;
export type StarterId = (typeof STARTERS)[number]["id"];

/**
 * What to offer whoever is asking. The card's follow-ups were written for its own words, so a turned-round answer
 * doesn't get them. A kid asking always gets the starters, and so does anyone with nothing else to go on.
 */
export function questionsFor(card: Card, answer: Pick<Answer, "swapped">, askerIsKid: boolean): { followUps: string[]; starters: boolean } {
  const followUps = answer.swapped ? [] : card.followUps;
  return { followUps, starters: askerIsKid || followUps.length === 0 };
}

/** A card where whoever holds the acorn makes up the questions, and the other person does the answering. */
const holderAsks = (card: Card) => card.kind === "ask" && card.swap === "none";

/**
 * The last line under the follow-ups: a nudge to follow up on the answer itself, naming whoever gave it.
 * Left off the cards where the asker isn't asking as they go: "You're the boss", and "You ask" cards where
 * the acorn holder makes up the questions.
 */
export function ownQuestionFor(card: Card, answererCalled: string): string | null {
  if (card.kind === "boss" || holderAsks(card)) return null;
  return `Then ask your own question about what ${answererCalled} said.`;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The line under the seats: who answers now, and at Badger's Burrow or on a "You ask" card, who is the one asking. */
export function captionFor(
  card: Card,
  place: Place,
  answer: Answer,
  step: number,
  answerCount: number,
  seats: Seat[],
  called: (id: string) => string,
  picker: string,
): string {
  if (card.kind === "boss") return `${cap(called(picker))} is the boss.`;
  const askerKind = seats.find((s) => s.id === answer.asker)?.kind;
  if (step === 0 && askerKind === "kid" && place.asker === "kid") return `${cap(called(answer.asker))} asks. ${cap(called(answer.seat))} answers.`;
  if (step > 0) return `Now ${called(answer.seat)}.`;
  if (answerCount > 1) return `${cap(called(answer.seat))} goes first.`;
  // On their own with a "You ask" card, they're the one asking: "answers this one" would say the opposite of the card.
  return holderAsks(card) ? `${cap(called(answer.seat))} asks the questions.` : `${cap(called(answer.seat))} answers this one.`;
}

// ---------- Mixed ages ----------

const BAND_ORDER: Band[] = ["5-8", "9-12", "13+"];

/** The deepest cards stay out when a younger kid than the picker is at the table. */
export function maxDepthFor(pickerBand: Band, kidBands: Band[]): number {
  const youngest = Math.min(...kidBands.map((b) => BAND_ORDER.indexOf(b)));
  return youngest < BAND_ORDER.indexOf(pickerBand) ? 2 : 3;
}

// ---------- A card in play ----------

export type PlayState = { hand: Card[]; chosen: Card | null; answers: Answer[] };
export type PlayAction = { type: "deal"; hand: Card[] } | { type: "pick"; card: Card; first: Answer } | { type: "pass"; next: Answer };

export const startHand = (hand: Card[]): PlayState => ({ hand, chosen: null, answers: [] });
export const startCard = (card: Card, first: Answer): PlayState => ({ hand: [card], chosen: card, answers: [first] });

export function playReducer(state: PlayState, action: PlayAction): PlayState {
  switch (action.type) {
    case "deal":
      return startHand(action.hand);
    case "pick":
      return { ...state, chosen: action.card, answers: [action.first] };
    case "pass":
      if (!state.chosen || state.answers.some((a) => a.seat === action.next.seat)) return state;
      return { ...state, answers: [...state.answers, action.next] };
  }
}

export const currentAnswer = (s: PlayState): Answer | null => s.answers[s.answers.length - 1] ?? null;

// ---------- The sitting ----------

/** After this many finished cards, Hazel offers to put the acorn away, then again every REST_AGAIN cards. */
export const REST_AFTER = 4;
export const REST_AGAIN = 2;

/** Whether finishing card number `done` should offer a rest, given when one was last offered. */
export function restDue(done: number, offeredAt: number | null): boolean {
  return offeredAt === null ? done >= REST_AFTER : done - offeredAt >= REST_AGAIN;
}
