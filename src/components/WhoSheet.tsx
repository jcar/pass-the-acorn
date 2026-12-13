import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { AVATAR_NAMES, AVATARS, type Avatar } from "../art";
import { BANDS, type Band } from "../data";
import { MAX_SEATS, newId, playersOf, tableReady, type Saved, type SeatDef } from "../store";
import { Art } from "./Art";

type Props = {
  saved: Saved;
  update: (fn: (s: Saved) => Saved) => void;
  forgetEverything: () => void;
  onClose: () => void;
  onAbout: () => void;
};

/**
 * Who's at the table. The first time it's one kid and one grown-up, and picking the kid's age is all it takes.
 * Anyone can add more kids (by nickname, so their cards don't repeat) and more grown-ups, up to six in all.
 */
export function WhoSheet({ saved, update, forgetEverything, onClose, onAbout }: Props) {
  const [adding, setAdding] = useState<null | "kid" | "new-kid">(null);
  const [confirmForget, setConfirmForget] = useState(false);
  const players = playersOf(saved);
  const ready = tableReady(players);
  const ref = useRef<HTMLDivElement>(null);
  const firstTime = saved.kids.length === 0 && !ready;
  const kidSeats = saved.table.filter((s) => s.kind === "kid");
  const full = saved.table.length >= MAX_SEATS;

  // Focus the sheet once when it opens; doing it on every render would pull focus out of a nickname box mid-word.
  useEffect(() => {
    ref.current?.focus();
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && ready && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ready, onClose]);

  const setTable = (fn: (t: SeatDef[]) => SeatDef[]) => update((s) => ({ ...s, table: fn(s.table) }));

  /** Seats a kid. If the only kid so far is the blank first-run one, this kid takes their place. */
  const seatKid = (seat: SeatDef) =>
    setTable((t) => {
      const kids = t.filter((s) => s.kind === "kid");
      const blank = kids.length === 1 && !("kidId" in kids[0]) && kids[0].kind === "kid" && !kids[0].band ? kids[0] : null;
      return blank ? t.map((s) => (s === blank ? seat : s)) : [...t, seat];
    });

  const seatedKidIds = new Set(saved.table.flatMap((s) => ("kidId" in s ? [s.kidId] : [])));
  const unseated = saved.kids.filter((k) => !seatedKidIds.has(k.id));
  const hasBandKid = kidSeats.some((s) => !("kidId" in s));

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
            const remove = saved.table.length > 2 || (seat.kind === "kid" && "kidId" in seat) ? () => setTable((t) => t.filter((s) => s.id !== seat.id)) : null;
            if (seat.kind === "grownup") {
              return (
                <li key={seat.id} className="seat-row">
                  <Art id={`avatar-${p?.avatar ?? "bramble"}`} sizes="48px" className="kid-avatar" />
                  <input
                    className="seat-name"
                    value={seat.name}
                    placeholder={p?.label ?? "Grown-up"}
                    aria-label="Grown-up's nickname (optional)"
                    maxLength={16}
                    autoComplete="off"
                    onChange={(e) => setTable((t) => t.map((s) => (s.id === seat.id ? { ...seat, name: e.target.value } : s)))}
                  />
                  {remove && <RemoveButton label={p?.label ?? "grown-up"} onClick={remove} />}
                </li>
              );
            }
            if ("kidId" in seat) {
              return (
                <li key={seat.id} className="seat-row">
                  <Art id={`avatar-${p?.avatar ?? "hazel"}`} sizes="48px" className="kid-avatar" />
                  <span className="kid-name">{p?.label}</span>
                  <span className="kid-band">{BANDS.find((b) => b.id === p?.band)?.label}</span>
                  {remove && <RemoveButton label={p?.label ?? "kid"} onClick={remove} />}
                </li>
              );
            }
            return (
              <li key={seat.id} className="seat-row seat-row-band">
                <fieldset className="field">
                  <legend>{kidSeats.length > 1 ? "How old is the kid without a nickname?" : "How old is the kid picking cards?"}</legend>
                  <BandChips value={seat.band} onChange={(b) => setTable((t) => t.map((s) => (s.id === seat.id ? { ...seat, band: b } : s)))} />
                </fieldset>
                {remove && <RemoveButton label="the kid" onClick={remove} />}
              </li>
            );
          })}
        </ul>

        {adding === "new-kid" ? (
          <AddKid
            onCancel={() => setAdding(null)}
            onAdd={(name, band, avatar) => {
              const id = newId();
              update((s) => ({ ...s, kids: [...s.kids, { id, name, band, avatar, seen: [] }] }));
              seatKid({ id: newId(), kind: "kid", kidId: id });
              setAdding(null);
            }}
          />
        ) : adding === "kid" ? (
          <div className="add-form" role="group" aria-label="Add a kid">
            {unseated.length > 0 && (
              <div className="kid-list">
                {unseated.map((k) => (
                  <button
                    key={k.id}
                    className="kid-row"
                    onClick={() => {
                      seatKid({ id: newId(), kind: "kid", kidId: k.id });
                      setAdding(null);
                    }}
                  >
                    <Art id={`avatar-${k.avatar}`} sizes="48px" className="kid-avatar" />
                    <span className="kid-name">{k.name}</span>
                    <span className="kid-band">{BANDS.find((b) => b.id === k.band)?.label}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="add-actions">
              <button className="btn btn-ghost" onClick={() => setAdding(null)}>
                Cancel
              </button>
              {!hasBandKid && (
                <button
                  className="btn btn-ghost"
                  onClick={() => {
                    seatKid({ id: newId(), kind: "kid", band: null });
                    setAdding(null);
                  }}
                >
                  Just an age
                </button>
              )}
              <button className="btn btn-acorn" onClick={() => setAdding("new-kid")}>
                New kid
              </button>
            </div>
          </div>
        ) : (
          !full && (
            <div className="add-seats">
              <button className="btn btn-quiet" onClick={() => (saved.kids.length || hasBandKid ? setAdding("kid") : setAdding("new-kid"))}>
                + Kid
              </button>
              <button className="btn btn-quiet" onClick={() => setTable((t) => [...t, { id: newId(), kind: "grownup", name: "" }])}>
                + Grown-up
              </button>
            </div>
          )
        )}

        <p className="sheet-small">
          A kid with a nickname gets cards that don't repeat, even across sittings. Everything here is saved on this device
          only.
        </p>
        {!ready && !firstTime && <p className="sheet-small sheet-warn">Add a kid and a grown-up to play.</p>}
        {kidSeats.length > 1 && hasBandKid && (
          <p className="sheet-small sheet-tip">Give every kid a nickname, so you can tell who’s picking and their cards don’t repeat.</p>
        )}

        <div className="sheet-foot">
          {(saved.kids.length > 0 || ready) &&
            (confirmForget ? (
              <button
                className="btn btn-ghost danger"
                onClick={() => {
                  forgetEverything();
                  setConfirmForget(false);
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

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className="seat-remove" onClick={onClick} aria-label={`Remove ${label} from the table`}>
      <span aria-hidden="true">×</span>
    </button>
  );
}

function BandChips({ value, onChange }: { value: Band | null; onChange: (b: Band) => void }) {
  return (
    <div className="chips" role="radiogroup">
      {BANDS.map((b) => (
        <button key={b.id} role="radio" aria-checked={value === b.id} className="chip" onClick={() => onChange(b.id)}>
          {b.label}
        </button>
      ))}
    </div>
  );
}

function AddKid({ onAdd, onCancel }: { onAdd: (name: string, band: Band, avatar: Avatar) => void; onCancel: () => void }) {
  const [name, setName] = useState("");
  const [band, setBand] = useState<Band | null>(null);
  const [avatar, setAvatar] = useState<Avatar | null>(null);
  const ready = name.trim() && band && avatar;
  return (
    <form
      className="add-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) onAdd(name.trim(), band!, avatar!);
      }}
    >
      <label className="field">
        <span>Nickname</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} autoComplete="off" autoFocus />
      </label>
      <fieldset className="field">
        <legend>Age</legend>
        <BandChips value={band} onChange={setBand} />
      </fieldset>
      <fieldset className="field">
        <legend>Pick an animal</legend>
        <div className="avatars" role="radiogroup">
          {AVATARS.map((a) => (
            <button
              type="button"
              key={a}
              role="radio"
              aria-checked={avatar === a}
              aria-label={AVATAR_NAMES[a]}
              className="avatar-pick"
              onClick={() => setAvatar(a)}
            >
              <Art id={`avatar-${a}`} sizes="64px" />
            </button>
          ))}
        </div>
      </fieldset>
      <div className="add-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-acorn" disabled={!ready}>
          Add
        </button>
      </div>
    </form>
  );
}
