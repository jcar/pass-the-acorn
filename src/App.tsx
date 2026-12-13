import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useCallback, useMemo, useRef, useState } from "react";
import { BANDS, PLACES, type Card, type Place } from "./data";
import { restDue } from "./play";
import { firstTable, pickers, playersOf, tableReady, useSaved, type Player } from "./store";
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
  const saidWho = tableReady(playersOf(saved));
  // A shared card can open before anyone has said who's at the table: play it as a kid of that card's age and a grown-up.
  const players = useMemo(() => {
    if (saidWho || !linked) return playersOf(saved);
    const table = firstTable().map((seat) => (seat.kind === "kid" ? { id: seat.id, kind: "kid" as const, band: linked.card.age } : seat));
    return playersOf({ kids: saved.kids, table });
  }, [saved, saidWho, linked]);
  const ready = tableReady(players);
  const [about, setAbout] = useState(() => location.hash === "#about");
  const [helpOpen, setHelpOpen] = useState(() => location.hash === "#help");
  const [whoOpen, setWhoOpen] = useState(!ready && !about && !helpOpen);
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

  // Cards seen this sitting, plus every card seen by a kid at the table who has a profile.
  // A card picked is marked seen for every kid with a profile at the table, since they all heard it.
  const sessionSeen = useRef(new Set<string>());
  const tableKids = useMemo(() => players.flatMap((p) => (p.kid ? [p.kid.id] : [])), [players]);
  // With no profiles, this sitting's own set, which fills as cards are picked. With profiles, it's rebuilt as they update.
  const seen = useMemo(
    () =>
      tableKids.length
        ? new Set([...sessionSeen.current, ...saved.kids.filter((k) => tableKids.includes(k.id)).flatMap((k) => k.seen)])
        : sessionSeen.current,
    [saved.kids, tableKids],
  );
  const markSeen = useCallback(
    (id: string) => {
      sessionSeen.current.add(id);
      if (tableKids.length)
        update((s) => ({ ...s, kids: s.kids.map((k) => (tableKids.includes(k.id) && !k.seen.includes(id) ? { ...k, seen: [...k.seen, id] } : k)) }));
    },
    [tableKids, update],
  );

  // Kids take turns picking, in seat order. The turn carries across places, and moves on with each finished card.
  const pickerTurn = useRef(0);
  const kidsWhoPick = pickers(players);
  const currentPicker = (): Player => kidsWhoPick[pickerTurn.current % kidsWhoPick.length];
  const advancePicker = (): Player => {
    pickerTurn.current += 1;
    return currentPicker();
  };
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
    pickerTurn.current = 0;
    setGoodnight(false);
    setPlace(null);
  };

  const who = <WhoButton players={players} ready={ready} onClick={() => setWhoOpen(true)} />;

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        {goodnight ? (
          <motion.main key="goodnight" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Goodnight onDone={startNewSitting} people={players.length} />
          </motion.main>
        ) : about ? (
          <motion.main key="about" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <AboutScreen
              onBack={() => showAbout(false)}
              onHelp={openHelp}
              onPlay={() => {
                showAbout(false);
                if (!ready) setWhoOpen(true);
              }}
            />
          </motion.main>
        ) : place && ready ? (
          <motion.main key={place.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <PlaceScreen
              key={`${place.id}-${players.map((p) => `${p.id}:${p.band ?? ""}`).join()}`}
              place={place}
              players={players}
              firstPicker={currentPicker()}
              advancePicker={advancePicker}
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
            <MapScreen onOpen={(p) => (ready ? setPlace(p) : setWhoOpen(true))} onAbout={() => showAbout(true)} onHelp={openHelp} who={who} />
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

/**
 * The button at the bottom of the map. With one kid and one grown-up it reads as it always has: the kid's name,
 * or their age. With more at the table it shows everyone's picture.
 */
function WhoButton({ players, ready, onClick }: { players: Player[]; ready: boolean; onClick: () => void }) {
  const kids = players.filter((p) => p.kind === "kid");
  const two = players.length === 2 && kids.length === 1;
  let body: React.ReactNode;
  if (!ready) body = <span>Who's here?</span>;
  else if (two && kids[0].kid)
    body = (
      <>
        <Art id={`avatar-${kids[0].avatar}`} sizes="40px" className="who-avatar" />
        <span>{kids[0].label}</span>
      </>
    );
  else if (two) body = <span>Ages {BANDS.find((b) => b.id === kids[0].band)?.label}</span>;
  else
    body = (
      <>
        <span className="who-stack" aria-hidden="true">
          {players.slice(0, 4).map((p) => (
            <Art key={p.id} id={`avatar-${p.avatar}`} sizes="40px" className="who-avatar" />
          ))}
        </span>
        <span>{players.length} at the table</span>
      </>
    );
  return (
    <button className="who" onClick={onClick} aria-label="Who's at the table">
      {body}
    </button>
  );
}
