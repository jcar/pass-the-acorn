import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { AVATAR_NAMES, AVATARS, type Avatar } from "../art";
import { BANDS, type Band } from "../data";
import { blankKid, MAX_SEATS, missing, newId, playersOf, type Kid, type Saved, type SeatDef } from "../store";
import { Art } from "./Art";

type Props = {
  saved: Saved;
  update: (fn: (s: Saved) => Saved) => void;
  forgetEverything: () => void;
  onClose: () => void;
  onAbout: () => void;
};

/**
 * Who's at the table. Everyone is a row that can be changed in place: a kid has an animal, a name and an age,
 * a grown-up an animal and a name. Names are optional, so the first time picking the kid's age is all it takes.
 * More kids and grown-ups can be added, up to six in all, and each kid has their own age.
 */
export function WhoSheet({ saved, update, forgetEverything, onClose, onAbout }: Props) {
  const [picking, setPicking] = useState<string | null>(null); // the seat whose animals are showing
  const [confirmForget, setConfirmForget] = useState(false);
  const players = playersOf(saved);
  const todo = missing(players);
  const ready = !todo;
  const ref = useRef<HTMLDivElement>(null);
  const kidOf = (seat: SeatDef) => (seat.kind === "kid" ? saved.kids.find((k) => k.id === seat.kidId) : undefined);
  const kidSeats = saved.table.filter((s) => s.kind === "kid");
  const grownupSeats = saved.table.filter((s) => s.kind === "grownup");
  const untouched = (k: Kid) => !k.name.trim() && !k.band && !k.seen.length;
  const firstTime = !ready && saved.kids.every(untouched) && saved.table.length === 2;
  const full = saved.table.length >= MAX_SEATS;
  const seatedKidIds = new Set(kidSeats.map((s) => (s.kind === "kid" ? s.kidId : "")));
  const away = saved.kids.filter((k) => k.name.trim() && !seatedKidIds.has(k.id));

  // Focus the sheet once when it opens; doing it on every render would pull focus out of a name box mid-word.
  useEffect(() => {
    ref.current?.focus();
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && ready && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ready, onClose]);

  const setKid = (id: string, patch: Partial<Kid>) => update((s) => ({ ...s, kids: s.kids.map((k) => (k.id === id ? { ...k, ...patch } : k)) }));
  const setGrownup = (id: string, patch: { name?: string; avatar?: Avatar }) =>
    update((s) => ({ ...s, table: s.table.map((seat) => (seat.id === id && seat.kind === "grownup" ? { ...seat, ...patch } : seat)) }));

  /** A new kid sits after the last kid, so the kids stay together above the grown-ups. */
  const afterLastKid = (table: SeatDef[], seat: SeatDef) => {
    const at = table.reduce((last, s, i) => (s.kind === "kid" ? i : last), -1);
    return [...table.slice(0, at + 1), seat, ...table.slice(at + 1)];
  };

  const addKid = () =>
    update((s) => {
      const used = new Set(playersOf(s).map((p) => p.avatar));
      const kid = blankKid(newId(), AVATARS.find((a) => !used.has(a)) ?? AVATARS[0]);
      return { ...s, kids: [...s.kids, kid], table: afterLastKid(s.table, { id: newId(), kind: "kid", kidId: kid.id }) };
    });

  /** Brings back a kid who was here before. If the only kid row is still blank, they take it. */
  const seatAgain = (kid: Kid) =>
    update((s) => {
      const seats = s.table.filter((x) => x.kind === "kid");
      const only = seats.length === 1 && seats[0].kind === "kid" ? s.kids.find((k) => k.id === (seats[0] as { kidId: string }).kidId) : undefined;
      if (only && untouched(only)) {
        return { ...s, kids: s.kids.filter((k) => k.id !== only.id), table: s.table.map((x) => (x === seats[0] ? { ...x, kidId: kid.id } : x)) };
      }
      return { ...s, table: afterLastKid(s.table, { id: newId(), kind: "kid", kidId: kid.id }) };
    });

  /**
   * Takes someone off the table. A kid with a name stays saved, so they can come back with their cards remembered;
   * a kid without one is forgotten. The table always keeps one kid row, so taking the last kid off leaves a blank one.
   */
  const removeSeat = (seat: SeatDef) =>
    update((s) => {
      if (seat.kind === "grownup") return { ...s, table: s.table.filter((x) => x.id !== seat.id) };
      const kid = s.kids.find((k) => k.id === seat.kidId);
      let kids = kid && !kid.name.trim() ? s.kids.filter((k) => k.id !== kid.id) : s.kids;
      let table = s.table.filter((x) => x.id !== seat.id);
      if (!table.some((x) => x.kind === "kid")) {
        const blank = blankKid(newId());
        kids = [...kids, blank];
        table = [{ id: newId(), kind: "kid", kidId: blank.id }, ...table];
      }
      return { ...s, kids, table };
    });

  return (
    <div className="sheet-backdrop" onClick={() => ready && onClose()}>
      <motion.div
        ref={ref}
        tabIndex={-1}
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="who-title"
        onClick={(e) => e.stopPropagation()}
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 260, damping: 30 }}
      >
        <h2 id="who-title" className="sheet-title">
          Who's at the table?
        </h2>
        {firstTime && (
          <p className="sheet-intro">
            Conversation cards for a kid and a grown-up, or a whole table.{" "}
            <button className="link-btn" onClick={onAbout}>
              New here? See how it works.
            </button>
          </p>
        )}

        <ul className="seat-list">
          {saved.table.map((seat) => {
            const p = players.find((x) => x.id === seat.id);
            if (!p) return null;
            const open = picking === seat.id;
            const animal = (
              <button
                className="seat-animal"
                aria-expanded={open}
                aria-label={`${AVATAR_NAMES[p.avatar]}. Change ${p.called}'s animal`}
                onClick={() => setPicking(open ? null : seat.id)}
              >
                <Art id={`avatar-${p.avatar}`} sizes="48px" className="kid-avatar" />
                <ChangeMark />
              </button>
            );
            if (seat.kind === "grownup") {
              return (
                <li key={seat.id} className="seat-row">
                  <div className="seat-top">
                    {animal}
                    <NameBox value={seat.name} placeholder="Mom, Dad, Grandma…" label="Grown-up's name (optional)" onChange={(name) => setGrownup(seat.id, { name })} />
                    {grownupSeats.length > 1 && <RemoveButton label={p.called} onClick={() => removeSeat(seat)} />}
                  </div>
                  {open && (
                    <Animals
                      value={p.avatar}
                      onPick={(avatar) => {
                        setGrownup(seat.id, { avatar });
                        setPicking(null);
                      }}
                    />
                  )}
                </li>
              );
            }
            const kid = kidOf(seat);
            if (!kid) return null;
            return (
              <li key={seat.id} className="seat-row">
                <div className="seat-top">
                  {animal}
                  <NameBox value={kid.name} placeholder="Kid's name (optional)" label="Kid's name (optional)" onChange={(name) => setKid(kid.id, { name })} />
                  {(kidSeats.length > 1 || kid.name.trim()) && <RemoveButton label={p.called} onClick={() => removeSeat(seat)} />}
                </div>
                {open && (
                  <Animals
                    value={kid.avatar}
                    onPick={(avatar) => {
                      setKid(kid.id, { avatar });
                      setPicking(null);
                    }}
                  />
                )}
                <div className="seat-age">
                  <span className="seat-age-label" aria-hidden="true">
                    Age
                  </span>
                  <BandChips label={`How old is ${p.called}?`} value={kid.band} onChange={(band) => setKid(kid.id, { band })} />
                </div>
              </li>
            );
          })}
        </ul>

        {!full && away.length > 0 && (
          <div className="away">
            <p className="away-label">Here before:</p>
            {away.map((k) => (
              <button key={k.id} className="away-kid" onClick={() => seatAgain(k)} aria-label={`Add ${k.name} to the table`}>
                <Art id={`avatar-${k.avatar}`} sizes="32px" className="away-avatar" />
                <span>+ {k.name}</span>
              </button>
            ))}
          </div>
        )}

        {!full && (
          <div className="add-seats">
            <button className="btn btn-quiet" onClick={addKid}>
              + Add a kid
            </button>
            <button className="btn btn-quiet" onClick={() => update((s) => ({ ...s, table: [...s.table, { id: newId(), kind: "grownup", name: "" }] }))}>
              + Add a grown-up
            </button>
          </div>
        )}

        <p className="sheet-small">
          Each kid gets cards for their own age, and their cards don't repeat. Names are optional. Everything here is saved on
          this device only.
        </p>

        <p className="sheet-todo" role="status">
          {todo}
        </p>
        <div className="sheet-foot">
          {!firstTime &&
            (confirmForget ? (
              <button
                className="btn btn-ghost danger"
                onClick={() => {
                  forgetEverything();
                  setConfirmForget(false);
                  setPicking(null);
                }}
              >
                Yes, forget everything
              </button>
            ) : (
              <button className="btn btn-ghost" onClick={() => setConfirmForget(true)}>
                Forget everything
              </button>
            ))}
          <button className="btn btn-acorn" disabled={!ready} onClick={onClose}>
            Done
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function NameBox({ value, placeholder, label, onChange }: { value: string; placeholder: string; label: string; onChange: (v: string) => void }) {
  return (
    <input
      className="seat-name"
      value={value}
      placeholder={placeholder}
      aria-label={label}
      maxLength={16}
      autoComplete="off"
      autoCapitalize="words"
      enterKeyHint="done"
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
    />
  );
}

/** The little pencil on someone's animal, so it reads as something you can change. */
function ChangeMark() {
  return (
    <span className="seat-animal-mark" aria-hidden="true">
      <svg viewBox="0 0 16 16" width="11" height="11">
        <path d="M11.2 1.8l3 3L5.5 13.5 2 14l.5-3.5z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className="seat-remove" onClick={onClick} aria-label={`Take ${label} off the table`}>
      <span aria-hidden="true">×</span>
    </button>
  );
}

function BandChips({ label, value, onChange }: { label: string; value: Band | null; onChange: (b: Band) => void }) {
  return (
    <div className="chips" role="radiogroup" aria-label={label}>
      {BANDS.map((b) => (
        <button key={b.id} role="radio" aria-checked={value === b.id} className="chip" onClick={() => onChange(b.id)}>
          {b.label}
        </button>
      ))}
    </div>
  );
}

function Animals({ value, onPick }: { value: Avatar; onPick: (a: Avatar) => void }) {
  return (
    <div className="animals" role="radiogroup" aria-label="Pick an animal">
      {AVATARS.map((a) => (
        <button key={a} role="radio" aria-checked={value === a} className="animal" onClick={() => onPick(a)}>
          <Art id={`avatar-${a}`} sizes="56px" />
          <span>{AVATAR_NAMES[a]}</span>
        </button>
      ))}
    </div>
  );
}
