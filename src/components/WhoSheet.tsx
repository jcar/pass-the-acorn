import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { AVATAR_NAMES, AVATARS, type Avatar } from "../art";
import { BANDS, type Band } from "../data";
import { bandOf, type Saved } from "../store";
import { Art } from "./Art";

type Props = {
  saved: Saved;
  update: (fn: (s: Saved) => Saved) => void;
  forgetEverything: () => void;
  onClose: () => void;
  onAbout: () => void;
};

export function WhoSheet({ saved, update, forgetEverything, onClose, onAbout }: Props) {
  const [adding, setAdding] = useState(false);
  const [confirmForget, setConfirmForget] = useState(false);
  const band = bandOf(saved);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && band && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [band, onClose]);

  return (
    <div className="sheet-backdrop" onClick={() => band && onClose()}>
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
        {saved.kids.length === 0 && !band && (
          <p className="sheet-intro">
            Conversation cards for a kid and a grown-up.{" "}
            <button className="link-btn" onClick={onAbout}>
              New here? See how it works.
            </button>
          </p>
        )}

        {saved.kids.length > 0 && (
          <div className="kid-list" role="radiogroup" aria-label="Who's picking">
            {saved.kids.map((k) => (
              <button
                key={k.id}
                role="radio"
                aria-checked={saved.activeKid === k.id}
                className="kid-row"
                onClick={() => update((s) => ({ ...s, activeKid: k.id }))}
              >
                <Art id={`avatar-${k.avatar}`} sizes="48px" className="kid-avatar" />
                <span className="kid-name">{k.name}</span>
                <span className="kid-band">{BANDS.find((b) => b.id === k.band)?.label}</span>
              </button>
            ))}
            <button
              role="radio"
              aria-checked={saved.activeKid === null}
              className="kid-row"
              onClick={() => update((s) => ({ ...s, activeKid: null }))}
            >
              <span className="kid-avatar kid-avatar-none" aria-hidden="true" />
              <span className="kid-name">Someone else</span>
            </button>
          </div>
        )}

        {!saved.activeKid && !adding && (
          <fieldset className="field">
            <legend>How old is the kid picking cards?</legend>
            <BandChips value={saved.band} onChange={(b) => update((s) => ({ ...s, band: b }))} />
          </fieldset>
        )}

        {adding ? (
          <AddKid
            onCancel={() => setAdding(false)}
            onAdd={(name, kidBand, avatar) => {
              const id = Math.random().toString(36).slice(2, 9);
              update((s) => ({ ...s, kids: [...s.kids, { id, name, band: kidBand, avatar, seen: [] }], activeKid: id }));
              setAdding(false);
            }}
          />
        ) : (
          <button className="btn btn-quiet add-kid" onClick={() => setAdding(true)}>
            Add a kid
          </button>
        )}

        <p className="sheet-small">
          Adding kids is optional. It keeps track of the cards each one has seen, so they don't repeat. It's saved on
          this device only.
        </p>

        <div className="sheet-foot">
          {(saved.kids.length > 0 || saved.band) &&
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
          <button className="btn btn-acorn" disabled={!band} onClick={onClose}>
            Done
          </button>
        </div>
      </motion.div>
    </div>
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
