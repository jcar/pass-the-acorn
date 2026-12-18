import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { hasArt } from "../art";
import { ACCENT, deal, KINDS, type Card, type Place } from "../data";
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
  startCard,
  startHand,
  waiting,
  type Seat,
} from "../play";
import type { Player } from "../store";
import { Acorn, Depth } from "./Acorn";
import { Art } from "./Art";
import { Starters } from "./Starters";
import { TableMode } from "./TableMode";

type Props = {
  place: Place;
  /** Everyone at the table, in seat order. One kid and one grown-up is the classic game. */
  players: Player[];
  /** Whose turn it is to pick when this place opens. */
  firstPicker: Player;
  /** Moves the pick on to the next kid and returns them. */
  advancePicker: () => Player;
  seen: Set<string>;
  markSeen: (id: string) => void;
  nextDealNumber: () => number;
  onHelp: () => void;
  tipRead: boolean;
  onTipRead: () => void;
  onBack: () => void;
  /** Counts a finished card toward the sitting; true when it's time to offer putting the acorn away. */
  onCardDone: () => boolean;
  onGoodnight: () => void;
  initialCard?: Card;
};

export function PlaceScreen(props: Props) {
  const { place, players, firstPicker, advancePicker, seen, markSeen, nextDealNumber, onHelp, tipRead, onTipRead, onBack, onCardDone, onGoodnight, initialCard } =
    props;
  const seats: Seat[] = players;
  const many = players.length > 2;
  const kidsWhoPick = players.filter((p) => p.kind === "kid" && p.band);
  const [picker, setPicker] = useState(firstPicker);

  const dealFor = (who: Player, avoid: string[] = []) =>
    deal(place, who.band!, seen, nextDealNumber(), { avoid, maxDepth: maxDepthFor(who.band!, kidsWhoPick.map((k) => k.band!)) });

  const [state, dispatch] = useReducer(playReducer, null, () =>
    initialCard ? startCard(initialCard, firstAnswer(initialCard, place, seats, firstPicker.id)) : startHand(dealFor(firstPicker)),
  );
  const { hand, chosen, answers } = state;
  const answer = currentAnswer(state);
  const [onTable, setOnTable] = useState(false);
  const [resting, setResting] = useState(false);
  const tableRef = useRef<HTMLElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  // Bring the flipped card into view; the hero above it is tall on phones.
  useEffect(() => {
    if (!chosen && !resting) return;
    const t = setTimeout(() => tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 250);
    return () => clearTimeout(t);
  }, [chosen, resting]);

  const newHand = (avoid: string[], who: Player = picker) => {
    // A shared #card= link has done its job once the next hand is dealt.
    if (location.hash.startsWith("#card=")) history.replaceState(null, "", location.pathname);
    dispatch({ type: "deal", hand: dealFor(who, avoid) });
  };

  const pick = (c: Card) => {
    markSeen(c.id);
    dispatch({ type: "pick", card: c, first: firstAnswer(c, place, seats, picker.id) });
  };

  const left = chosen ? waiting(chosen, place, seats, answers) : [];
  const passTo = (seat: Seat) => {
    if (!chosen || !answer) return;
    dispatch({ type: "pass", next: answerFor(chosen, place, seats, seat, answer.seat, picker.id) });
  };
  const passAlong = () => {
    const next = answer && nextInLine(seats, left, answer.seat);
    if (next) passTo(next);
  };

  // Passing on a card deals the same picker three others: it was their pick to pass on.
  const passOnCard = () => {
    if (chosen) markSeen(chosen.id);
    newHand(hand.map((c) => c.id));
  };

  const nextCard = () => {
    if (!chosen) return;
    const who = advancePicker();
    setPicker(who);
    if (onCardDone()) setResting(true);
    else newHand([chosen.id], who);
  };

  const oneMore = () => {
    setResting(false);
    newHand(chosen ? [chosen.id] : []);
  };

  const closeTable = useCallback(() => setOnTable(false), []);

  const byId = (id: string) => players.find((p) => p.id === id);
  const called = (id: string) => byId(id)?.called ?? "";
  const holder = answer ? byId(answer.seat) : undefined;
  const asker = answer ? byId(answer.asker) : undefined;
  const caption = chosen && answer ? captionFor(chosen, place, answer, answers.length - 1, answers.length + left.length, seats, called, picker.id) : "";
  const asks = chosen && answer ? questionsFor(chosen, answer, asker?.kind === "kid") : null;
  const ownQuestion = chosen && answer ? ownQuestionFor(chosen, called(answer.seat)) : null;
  const how = chosen?.cue ?? (chosen?.kind ? KINDS[chosen.kind].how : null);
  const soleKid = players.filter((p) => p.kind === "kid");
  const restName = soleKid.length === 1 ? soleKid[0].kid?.name.trim() || undefined : undefined;

  return (
    <div className="place" style={{ "--accent": ACCENT[place.id] } as React.CSSProperties}>
      <section className="hero">
        <Art id={`hero-${place.id}`} sizes="(min-width: 560px) 520px, 100vw" className="hero-art" eager />
        <button className="back" onClick={onBack} aria-label="Back to the map">
          <span aria-hidden="true">←</span> Map
        </button>
        <div className="hero-text">
          <h1 className="place-name">
            <span className="misreg" data-text={place.place}>
              {place.place}
            </span>
          </h1>
          <p className="place-blurb">
            {place.name}. {place.blurb}
          </p>
        </div>
      </section>

      <AnimatePresence>
        {!tipRead && (
          <motion.aside className="tip" exit={{ opacity: 0, height: 0, marginBottom: 0 }} initial={false}>
            <p>
              <b>For the grown-up:</b> {place.tip}
            </p>
            <button className="btn btn-quiet" onClick={onTipRead}>
              Got it
            </button>
          </motion.aside>
        )}
      </AnimatePresence>

      <section className="table" aria-live="polite" ref={tableRef}>
        <AnimatePresence mode="popLayout">
          {resting ? (
            <Rest key="rest" name={restName} onAway={onGoodnight} onMore={oneMore} />
          ) : !chosen || !answer || !holder ? (
            <motion.div key={hand.map((c) => c.id).join()} className="fan-wrap" exit={{ opacity: 0 }}>
              <p className="fan-hint">{kidsWhoPick.length > 1 ? `${picker.label} picks a card.` : "Pick a card."}</p>
              <div className="fan">
                {hand.map((c, i) => (
                  <motion.button
                    key={c.id}
                    layoutId={`card-${c.id}`}
                    className="fan-card"
                    onClick={() => pick(c)}
                    aria-label={`Card ${i + 1} of ${hand.length}, depth ${c.depth} of 3`}
                    initial={{ opacity: 0, y: 80, rotate: 0 }}
                    animate={{ opacity: 1, y: i === 1 ? -10 : 6, rotate: (i - 1) * 9 }}
                    transition={{ delay: i * 0.08, type: "spring", stiffness: 220, damping: 20 }}
                    whileHover={{ y: -18 }}
                    whileTap={{ scale: 0.97 }}
                  >
                    <CardBack place={place} depth={c.depth} />
                  </motion.button>
                ))}
              </div>
              <div className="fan-foot">
                <button className="btn btn-ghost" onClick={passOnCard}>
                  None of these
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div key={chosen.id} className="play" exit={{ opacity: 0, y: 30 }}>
              <motion.div layoutId={`card-${chosen.id}`} className="big-card" transition={{ type: "spring", stiffness: 200, damping: 24 }}>
                <motion.div
                  className="flipper"
                  initial={{ rotateY: 180 }}
                  animate={{ rotateY: 0 }}
                  transition={{ delay: 0.3, duration: 0.7, ease: [0.3, 0.7, 0.2, 1] }}
                >
                  <div className="face face-back">
                    <CardBack place={place} depth={chosen.depth} />
                  </div>
                  <CardFront place={place} card={chosen} prompt={answer.prompt} />
                </motion.div>
              </motion.div>

              <button className="link-btn table-link" onClick={() => setOnTable(true)}>
                Lay it on the table
              </button>

              <TurnSeats
                players={players}
                holder={answer.seat}
                answered={answers.map((a) => a.seat)}
                canPassTo={many ? left.map((s) => s.id) : []}
                onPassTo={(id) => passTo(byId(id)!)}
                caption={caption}
              />

              {how && answers.length === 1 && <p className="how-note">{how}</p>}

              {holder.kind === "grownup" && chosen.depth >= 2 && (
                <p className="grownup-note">Answer for real, at a size they can carry.</p>
              )}

              {chosen.depth === 3 && (
                <p className="heavy-note">
                  A deeper one. Listen first, and stay calm whatever comes up.{" "}
                  <button className="link-btn" onClick={onHelp}>
                    If something serious comes up
                  </button>
                </p>
              )}

              {asks && (
                <AnimatePresence mode="wait">
                  <motion.div key={answers.length} className="followups" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    <p className="followups-label">For {called(answer.asker)} to ask</p>
                    {asks.followUps.map((f) => (
                      <p key={f} className="followup">
                        {f}
                      </p>
                    ))}
                    {asks.starters && <Starters />}
                    {ownQuestion && <p className="followup followup-own">{ownQuestion}</p>}
                  </motion.div>
                </AnimatePresence>
              )}

              <div className="actions">
                {left.length ? (
                  <button className="btn btn-acorn" onClick={passAlong}>
                    <Acorn size={20} /> Pass the acorn
                  </button>
                ) : (
                  <button className="btn btn-acorn" onClick={nextCard}>
                    Next card
                  </button>
                )}
                {/* Whoever answers first can always pass on the card, and a passed card doesn't count toward the sitting.
                    Later on, anyone who'd rather not answer just passes the acorn along. */}
                {answers.length === 1 ? (
                  <button className="btn btn-ghost" onClick={passOnCard}>
                    Pass on this one
                  </button>
                ) : (
                  left.length > 0 && (
                    <button className="btn btn-ghost" onClick={nextCard}>
                      Next card
                    </button>
                  )
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <button className="about-link help-link" onClick={onHelp}>
          Need help?
        </button>
      </section>

      <AnimatePresence>
        {onTable && chosen && answer && <TableMode place={place} card={chosen} prompt={answer.prompt} caption={caption} onClose={closeTable} />}
      </AnimatePresence>
    </div>
  );
}

function CardBack({ place, depth }: { place: Place; depth: number }) {
  return (
    <div className="card-back">
      <div className="card-back-inner">
        <Art id={`badge-${place.id}`} sizes="160px" className="card-back-badge" eager />
        <span className="card-back-depth">
          <Depth depth={depth} size={14} />
        </span>
      </div>
    </div>
  );
}

function CardFront({ place, card, prompt }: { place: Place; card: Card; prompt: string }) {
  return (
    <article className="face face-front card-front">
      <div className="vignette">
        {hasArt(card.id) ? (
          <Art id={card.id} sizes="(min-width: 480px) 420px, 90vw" className="vignette-art" eager />
        ) : (
          <Art id={`badge-${place.id}`} sizes="160px" className="vignette-stand-in" eager />
        )}
      </div>
      <div className="card-meta">
        <span>{place.name}</span>
        <Depth depth={card.depth} />
      </div>
      {card.kind && <p className="kind-tag">{KINDS[card.kind].label}</p>}
      <AnimatePresence mode="wait" initial={false}>
        <motion.h2 key={prompt} className="prompt" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          {prompt}
        </motion.h2>
      </AnimatePresence>
    </article>
  );
}

/**
 * Everyone at the table, with the acorn on whoever answers now. With three or more, anyone still to answer
 * can be tapped to pass them the acorn, and whoever has answered is marked with a small acorn.
 */
function TurnSeats({
  players,
  holder,
  answered,
  canPassTo,
  onPassTo,
  caption,
}: {
  players: Player[];
  holder: string;
  answered: string[];
  canPassTo: string[];
  onPassTo: (id: string) => void;
  caption: string;
}) {
  const many = players.length > 2;
  return (
    <div className="turn">
      <div className={`seats ${many ? "seats-many" : ""}`}>
        {players.map((p, i) => {
          const on = p.id === holder;
          const done = many && !on && answered.includes(p.id);
          const tappable = canPassTo.includes(p.id);
          const inner = (
            <>
              <div className="seat-acorn">
                {on && (
                  <motion.span
                    layoutId="acorn"
                    className="acorn-token"
                    transition={{ type: "spring", stiffness: 300, damping: 14 }}
                    initial={{ y: -26, rotate: -40 }}
                    animate={{ y: 0, rotate: 0 }}
                  >
                    <Acorn size={many ? 24 : 30} />
                  </motion.span>
                )}
                {done && <Acorn size={14} empty className="seat-done-mark" />}
              </div>
              <Art id={`avatar-${p.avatar}`} sizes="64px" className="seat-avatar" eager />
              <span className="seat-label">{p.label}</span>
            </>
          );
          return (
            <div key={p.id} className="seat-slot">
              {i > 0 && !many && <span className="seat-path" aria-hidden="true" />}
              {tappable ? (
                <button className="seat seat-tap" onClick={() => onPassTo(p.id)} aria-label={`Pass the acorn to ${p.label}`}>
                  {inner}
                </button>
              ) : (
                <div className={`seat ${on ? "seat-on" : ""} ${done ? "seat-done" : ""}`}>{inner}</div>
              )}
            </div>
          );
        })}
      </div>
      <p className="turn-caption">{caption}</p>
      {canPassTo.length > 1 && <p className="seat-hint">Tap someone to pass them the acorn.</p>}
    </div>
  );
}

/** Hazel offers to stop while it still feels good. Stopping is the big button; one more is always there. */
function Rest({ name, onAway, onMore }: { name?: string; onAway: () => void; onMore: () => void }) {
  return (
    <motion.div className="rest" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      <Art id="avatar-hazel" sizes="120px" className="rest-hazel" eager />
      <h2 className="rest-title">That's a good sitting.</h2>
      <p className="rest-body">
        You could stop here, while it still feels good{name ? `, ${name}` : ""}. The acorn will be here next time.
      </p>
      <div className="actions">
        <button className="btn btn-acorn" onClick={onAway}>
          <Acorn size={20} /> Put the acorn away
        </button>
        <button className="btn btn-ghost" onClick={onMore}>
          One more
        </button>
      </div>
    </motion.div>
  );
}
