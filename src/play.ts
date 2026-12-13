// The rules of a card in play, kept apart from the screen so they can be tested without a browser.
// Everything random (the deal, who goes first) happens outside the reducer and arrives in its actions.
import type { Card, Place } from "./data";

export type Who = "kid" | "grownup";
export const other = (w: Who): Who => (w === "kid" ? "grownup" : "kid");

/** One answer to a card: who answers, who asks, and the words they answer. */
export type Turn = { answering: Who; asking: Who; prompt: string; swapped: boolean };

/** Who each card is written for: the grown-up at Badger's Burrow, the kid everywhere else. */
export const naturalAnswerer = (place: Place): Who => (place.asker === "kid" ? "grownup" : "kid");

/**
 * The answers a card gets, in order. The card's own words always go to the person it was written for;
 * the other person gets the same words or the card's swap, and whoever goes first answers first.
 */
export function turnsFor(card: Card, place: Place, first: Who): Turn[] {
  const natural = naturalAnswerer(place);
  const main: Turn = { answering: natural, asking: other(natural), prompt: card.prompt, swapped: false };
  if (card.swap === "none") return [main];
  const reworded = card.swap !== undefined && card.swap !== "same";
  const back: Turn = {
    answering: other(natural),
    asking: natural,
    prompt: reworded ? card.swap! : card.prompt,
    swapped: reworded,
  };
  return first === natural ? [main, back] : [back, main];
}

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
 * What to offer whoever is asking. The card's follow-ups were written for its own words, so a reworded turn
 * doesn't get them. A kid asking always gets the starters, and so does anyone with nothing else to go on.
 */
export function questionsFor(card: Card, turn: Turn): { followUps: string[]; starters: boolean } {
  const followUps = turn.swapped ? [] : card.followUps;
  return { followUps, starters: turn.asking === "kid" || followUps.length === 0 };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The line under the seats: who answers now, and at Badger's Burrow, that the kid is the one asking. */
export function captionFor(card: Card, place: Place, turn: Turn, step: number, turnCount: number, kidName: string): string {
  const name = (w: Who) => (w === "kid" ? kidName : "the grown-up");
  if (card.kind === "boss") return `${cap(kidName)} is the boss.`;
  if (step === 0 && turn.asking === "kid" && place.asker === "kid") return `${cap(kidName)} asks. The grown-up answers.`;
  if (step > 0) return `Now ${name(turn.answering)}.`;
  return turnCount > 1 ? `${cap(name(turn.answering))} goes first.` : `${cap(name(turn.answering))} answers this one.`;
}

// ---------- A card in play ----------

export type PlayState = { hand: Card[]; chosen: Card | null; turns: Turn[]; step: number };
export type PlayAction =
  | { type: "deal"; hand: Card[] }
  | { type: "pick"; card: Card; turns: Turn[] }
  | { type: "passAcorn" };

export const startHand = (hand: Card[]): PlayState => ({ hand, chosen: null, turns: [], step: 0 });
export const startCard = (card: Card, turns: Turn[]): PlayState => ({ hand: [card], chosen: card, turns, step: 0 });

export function playReducer(state: PlayState, action: PlayAction): PlayState {
  switch (action.type) {
    case "deal":
      return startHand(action.hand);
    case "pick":
      return { ...state, chosen: action.card, turns: action.turns, step: 0 };
    case "passAcorn":
      return state.chosen && state.step < state.turns.length - 1 ? { ...state, step: state.step + 1 } : state;
  }
}

export const currentTurn = (s: PlayState): Turn | null => s.turns[s.step] ?? null;
export const isLastTurn = (s: PlayState): boolean => s.step >= s.turns.length - 1;

// ---------- The sitting ----------

/** After this many finished cards, Hazel offers to put the acorn away, then again every REST_AGAIN cards. */
export const REST_AFTER = 4;
export const REST_AGAIN = 2;

/** Whether finishing card number `done` should offer a rest, given when one was last offered. */
export function restDue(done: number, offeredAt: number | null): boolean {
  return offeredAt === null ? done >= REST_AFTER : done - offeredAt >= REST_AGAIN;
}
