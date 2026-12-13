import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { hasArt, type Avatar } from "../art";
import { ACCENT, deal, firstAnswerer, KINDS, type Band, type Card, type Place } from "../data";
import { captionFor, currentTurn, isLastTurn, playReducer, questionsFor, startCard, startHand, turnsFor, type Who } from "../play";
import type { Kid } from "../store";
import { Acorn, Depth } from "./Acorn";
import { Art } from "./Art";
import { Starters } from "./Starters";
import { TableMode } from "./TableMode";

type Props = {
  place: Place;
  band: Band;
  kid: Kid | null;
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
  const { place, band, kid, seen, markSeen, nextDealNumber, onHelp, tipRead, onTipRead, onBack, onCardDone, onGoodnight, initialCard } = props;
  const [state, dispatch] = useReducer(playReducer, null, () =>
    initialCard ? startCard(initialCard, turnsFor(initialCard, place, firstAnswerer(place))) : startHand(deal(place, band, seen, nextDealNumber())),
  );
  const { hand, chosen } = state;
  const turn = currentTurn(state);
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

  const newHand = (avoid: string[]) => {
    // A shared #card= link has done its job once the next hand is dealt.
    if (location.hash.startsWith("#card=")) history.replaceState(null, "", location.pathname);
    dispatch({ type: "deal", hand: deal(place, band, seen, nextDealNumber(), avoid) });
  };

  const pick = (c: Card) => {
    markSeen(c.id);
    dispatch({ type: "pick", card: c, turns: turnsFor(c, place, firstAnswerer(place)) });
  };

  const passOnCard = () => {
    if (chosen) markSeen(chosen.id);
    newHand(hand.map((c) => c.id));
  };

  const nextCard = () => {
    if (!chosen) return;
    if (onCardDone()) setResting(true);
    else newHand([chosen.id]);
  };

  const oneMore = () => {
    setResting(false);
    newHand(chosen ? [chosen.id] : []);
  };

  const closeTable = useCallback(() => setOnTable(false), []);

  const kidName = kid?.name ?? "the kid";
  const nameOf = (w: Who) => (w === "kid" ? kidName : "the grown-up");
  const caption = turn && chosen ? captionFor(chosen, place, turn, state.step, state.turns.length, kidName) : "";
  const asks = chosen && turn ? questionsFor(chosen, turn) : null;
  const how = chosen?.cue ?? (chosen?.kind ? KINDS[chosen.kind].how : null);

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
            <Rest key="rest" kid={kid} onAway={onGoodnight} onMore={oneMore} />
          ) : !chosen || !turn ? (
            <motion.div key={hand.map((c) => c.id).join()} className="fan-wrap" exit={{ opacity: 0 }}>
              <p className="fan-hint">Pick a card.</p>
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
                  <CardFront place={place} card={chosen} prompt={turn.prompt} />
                </motion.div>
              </motion.div>

              <button className="link-btn table-link" onClick={() => setOnTable(true)}>
                Lay it on the table
              </button>

              <TurnSeats kid={kid} answering={turn.answering} caption={caption} />

              {how && state.step === 0 && <p className="how-note">{how}</p>}

              {turn.answering === "grownup" && chosen.depth >= 2 && (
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
                  <motion.div key={state.step} className="followups" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    <p className="followups-label">For {nameOf(turn.asking)} to ask</p>
                    {asks.followUps.map((f) => (
                      <p key={f} className="followup">
                        {f}
                      </p>
                    ))}
                    {asks.starters && <Starters />}
                    <p className="followup followup-own">Then ask your own about what they said.</p>
                  </motion.div>
                </AnimatePresence>
              )}

              <div className="actions">
                {isLastTurn(state) ? (
                  <button className="btn btn-acorn" onClick={nextCard}>
                    Next card
                  </button>
                ) : (
                  <button className="btn btn-acorn" onClick={() => dispatch({ type: "passAcorn" })}>
                    <Acorn size={20} /> Pass the acorn
                  </button>
                )}
                {/* Whoever answers first can always pass, and a passed card doesn't count toward the sitting. */}
                {state.step === 0 && (
                  <button className="btn btn-ghost" onClick={passOnCard}>
                    Pass on this one
                  </button>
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
        {onTable && chosen && turn && <TableMode place={place} card={chosen} prompt={turn.prompt} caption={caption} onClose={closeTable} />}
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

function TurnSeats({ kid, answering, caption }: { kid: Kid | null; answering: Who; caption: string }) {
  const seat = (who: Who, avatar: Avatar, label: string) => (
    <div className={`seat ${answering === who ? "seat-on" : ""}`}>
      <div className="seat-acorn">
        {answering === who && (
          <motion.span
            layoutId="acorn"
            className="acorn-token"
            transition={{ type: "spring", stiffness: 300, damping: 14 }}
            initial={{ y: -26, rotate: -40 }}
            animate={{ y: 0, rotate: 0 }}
          >
            <Acorn size={30} />
          </motion.span>
        )}
      </div>
      <Art id={`avatar-${avatar}`} sizes="64px" className="seat-avatar" eager />
      <span className="seat-label">{label}</span>
    </div>
  );
  return (
    <div className="turn">
      <div className="seats">
        {seat("kid", kid?.avatar ?? "hazel", kid?.name ?? "Kid")}
        <span className="seat-path" aria-hidden="true" />
        {seat("grownup", kid?.avatar === "bramble" ? "olwen" : "bramble", "Grown-up")}
      </div>
      <p className="turn-caption">{caption}</p>
    </div>
  );
}

/** Hazel offers to stop while it still feels good. Stopping is the big button; one more is always there. */
function Rest({ kid, onAway, onMore }: { kid: Kid | null; onAway: () => void; onMore: () => void }) {
  return (
    <motion.div className="rest" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      <Art id="avatar-hazel" sizes="120px" className="rest-hazel" eager />
      <h2 className="rest-title">That's a good sitting.</h2>
      <p className="rest-body">
        You could stop here, while it still feels good{kid ? `, ${kid.name}` : ""}. The acorn will be here next time.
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
