import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { hasArt, type Avatar } from "../art";
import { ACCENT, deal, firstAnswerer, KINDS, type Band, type Card, type Place } from "../data";
import type { Kid } from "../store";
import { Acorn, Depth } from "./Acorn";
import { Art } from "./Art";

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
  initialCard?: Card;
};

type Who = "kid" | "grownup";
const other = (w: Who): Who => (w === "kid" ? "grownup" : "kid");

export function PlaceScreen({ place, band, kid, seen, markSeen, nextDealNumber, onHelp, tipRead, onTipRead, onBack, initialCard }: Props) {
  const [hand, setHand] = useState<Card[]>(() => (initialCard ? [initialCard] : deal(place, band, seen, nextDealNumber())));
  const [chosen, setChosen] = useState<Card | null>(initialCard ?? null);
  const tableRef = useRef<HTMLElement>(null);
  const [first, setFirst] = useState<Who>("kid");
  const [turn, setTurn] = useState<0 | 1>(0);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  // Bring the flipped card into view; the hero above it is tall on phones.
  useEffect(() => {
    if (!chosen) return;
    const t = setTimeout(() => tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 250);
    return () => clearTimeout(t);
  }, [chosen]);

  const newHand = (avoid: string[]) => {
    setChosen(null);
    setTurn(0);
    setShown(0);
    setHand(deal(place, band, seen, nextDealNumber(), avoid));
  };

  const pick = (c: Card) => {
    markSeen(c.id);
    setFirst(firstAnswerer(place));
    setTurn(0);
    setShown(0);
    setChosen(c);
  };

  const pass = () => {
    if (chosen) markSeen(chosen.id);
    newHand(hand.map((c) => c.id));
  };

  const answering = turn === 0 ? first : other(first);
  const asker = answering === "kid" ? "the grown-up" : (kid?.name ?? "the kid");
  const kidName = kid?.name ?? "the kid";
  const how = chosen?.cue ?? (chosen?.kind ? KINDS[chosen.kind].how : null);
  const caption =
    chosen?.kind === "boss"
      ? `${cap(kidName)} is the boss.`
      : place.asker === "kid" && turn === 0
      ? `${cap(kidName)} asks. The grown-up answers.`
      : turn === 0
        ? `${answering === "kid" ? cap(kidName) : "The grown-up"} goes first.`
        : `Now ${answering === "kid" ? kidName : "the grown-up"}.`;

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
          {!chosen ? (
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
                  <CardFront place={place} card={chosen} />
                </motion.div>
              </motion.div>

              <Turn kid={kid} answering={answering} caption={caption} />

              {how && <p className="how-note">{how}</p>}

              {chosen.depth === 3 && (
                <p className="heavy-note">
                  A deeper one. Listen first, and stay calm whatever comes up.{" "}
                  <button className="link-btn" onClick={onHelp}>
                    If something serious comes up
                  </button>
                </p>
              )}

              <div className="followups">
                {shown > 0 && <p className="followups-label">Follow-up for {asker} to ask</p>}
                <AnimatePresence initial={false}>
                  {chosen.followUps.slice(0, shown).map((f) => (
                    <motion.p key={f} className="followup" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
                      {f}
                    </motion.p>
                  ))}
                  {shown >= chosen.followUps.length && shown > 0 && (
                    <motion.p key="own" className="followup followup-own" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                      Now ask your own follow-up about what they said.
                    </motion.p>
                  )}
                </AnimatePresence>
                {shown < chosen.followUps.length && (
                  <button className="btn btn-quiet" onClick={() => setShown((n) => n + 1)}>
                    {shown === 0 ? "Show a follow-up question" : "Show another follow-up"}
                  </button>
                )}
              </div>

              <div className="actions">
                {turn === 0 ? (
                  <button className="btn btn-acorn" onClick={() => setTurn(1)}>
                    <Acorn size={20} /> Pass the acorn
                  </button>
                ) : (
                  <button className="btn btn-acorn" onClick={() => newHand([chosen.id])}>
                    Three new cards
                  </button>
                )}
                <button className="btn btn-ghost" onClick={pass}>
                  Pass
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {!chosen && (
          <button className="btn btn-ghost pass-fan" onClick={pass}>
            Pass, deal three others
          </button>
        )}
        <button className="about-link help-link" onClick={onHelp}>
          Need help?
        </button>
      </section>
    </div>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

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

function CardFront({ place, card }: { place: Place; card: Card }) {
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
      <h2 className="prompt">{card.prompt}</h2>
    </article>
  );
}

function Turn({ kid, answering, caption }: { kid: Kid | null; answering: Who; caption: string }) {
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
