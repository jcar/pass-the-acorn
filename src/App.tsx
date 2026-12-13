import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useCallback, useMemo, useRef, useState } from "react";
import { BANDS, PLACES, type Card, type Place } from "./data";
import { restDue } from "./play";
import { activeKidOf, bandOf, useSaved } from "./store";
import { AboutScreen } from "./components/AboutScreen";
import { Goodnight } from "./components/Goodnight";
import { Art } from "./components/Art";
import { HelpSheet } from "./components/HelpSheet";
import { MapScreen } from "./components/MapScreen";
import { PlaceScreen } from "./components/PlaceScreen";
import { WhoSheet } from "./components/WhoSheet";

/** #card=<id> opens that card face up: handy for reviewing art and sharing a favourite. */
function cardFromHash(): { place: Place; card: Card } | null {
  const id = new URLSearchParams(location.hash.slice(1)).get("card");
  for (const place of PLACES) {
    const card = place.cards.find((c) => c.id === id);
    if (card) return { place, card };
  }
  return null;
}

export function App() {
  const { saved, update, forgetEverything } = useSaved();
  const [linked, setLinked] = useState(cardFromHash);
  const [place, setPlace] = useState<Place | null>(linked?.place ?? null);
  const band = bandOf(saved) ?? linked?.card.age ?? null;
  const kid = activeKidOf(saved);
  const [about, setAbout] = useState(() => location.hash === "#about");
  const [helpOpen, setHelpOpen] = useState(() => location.hash === "#help");
  const [whoOpen, setWhoOpen] = useState(!band && !linked && !about && !helpOpen);
  const openHelp = useCallback(() => setHelpOpen(true), []);
  const closeHelp = useCallback(() => {
    if (location.hash === "#help") history.replaceState(null, "", location.pathname);
    setHelpOpen(false);
  }, []);

  // #about is linkable, so the page can be shared on its own.
  const showAbout = (on: boolean) => {
    history.replaceState(null, "", on ? "#about" : location.pathname);
    setAbout(on);
    if (on) setWhoOpen(false);
  };

  // Without a profile, "seen" lasts for this sitting only. With one, it's kept per kid.
  const sessionSeen = useRef(new Set<string>());
  const seen = useMemo(() => (kid ? new Set(kid.seen) : sessionSeen.current), [kid]);
  const markSeen = useCallback(
    (id: string) => {
      sessionSeen.current.add(id);
      if (kid) update((s) => ({ ...s, kids: s.kids.map((k) => (k.id === kid.id && !k.seen.includes(id) ? { ...k, seen: [...k.seen, id] } : k)) }));
    },
    [kid, update],
  );
  const deals = useRef(0);
  const nextDealNumber = useCallback(() => deals.current++, []);

  // A sitting: how many cards have been finished, and when Hazel last offered to stop. Never shown as a number.
  const sitting = useRef<{ done: number; offeredAt: number | null }>({ done: 0, offeredAt: null });
  const [goodnight, setGoodnight] = useState(false);
  const onCardDone = useCallback(() => {
    const s = sitting.current;
    s.done += 1;
    if (!restDue(s.done, s.offeredAt)) return false;
    s.offeredAt = s.done;
    return true;
  }, []);
  const startNewSitting = () => {
    sitting.current = { done: 0, offeredAt: null };
    deals.current = 0;
    setGoodnight(false);
    setPlace(null);
  };

  const who = (
    <button className="who" onClick={() => setWhoOpen(true)} aria-label="Who's at the table">
      {kid ? (
        <>
          <Art id={`avatar-${kid.avatar}`} sizes="40px" className="who-avatar" />
          <span>{kid.name}</span>
        </>
      ) : (
        <span>{band ? `Ages ${BANDS.find((b) => b.id === band)?.label}` : "Who's here?"}</span>
      )}
    </button>
  );

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        {goodnight ? (
          <motion.main key="goodnight" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Goodnight onDone={startNewSitting} />
          </motion.main>
        ) : about ? (
          <motion.main key="about" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <AboutScreen
              onBack={() => showAbout(false)}
              onHelp={openHelp}
              onPlay={() => {
                showAbout(false);
                if (!band) setWhoOpen(true);
              }}
            />
          </motion.main>
        ) : place && band ? (
          <motion.main key={place.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <PlaceScreen
              key={`${place.id}-${band}-${kid?.id ?? ""}`}
              place={place}
              band={band}
              kid={kid}
              seen={seen}
              markSeen={markSeen}
              nextDealNumber={nextDealNumber}
              onHelp={openHelp}
              tipRead={saved.tipsRead.includes(place.id)}
              onTipRead={() => update((s) => ({ ...s, tipsRead: [...s.tipsRead, place.id] }))}
              onCardDone={onCardDone}
              onGoodnight={() => {
                if (location.hash) history.replaceState(null, "", location.pathname);
                setLinked(null);
                setGoodnight(true);
              }}
              onBack={() => {
                if (location.hash) history.replaceState(null, "", location.pathname);
                setLinked(null);
                setPlace(null);
              }}
              initialCard={linked?.place.id === place.id ? linked.card : undefined}
            />
          </motion.main>
        ) : (
          <motion.main key="map" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <MapScreen onOpen={(p) => (band ? setPlace(p) : setWhoOpen(true))} onAbout={() => showAbout(true)} onHelp={openHelp} who={who} />
          </motion.main>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {whoOpen && <WhoSheet saved={saved} update={update} forgetEverything={forgetEverything} onClose={() => setWhoOpen(false)} onAbout={() => showAbout(true)} />}
      </AnimatePresence>
      <AnimatePresence>{helpOpen && <HelpSheet onClose={closeHelp} />}</AnimatePresence>
    </MotionConfig>
  );
}
