import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { hasArt } from "../art";
import { ACCENT, KINDS, type Card, type Place } from "../data";
import { Depth } from "./Acorn";
import { Art } from "./Art";

/**
 * The card on its own, big, for a phone lying in the middle of the table. No buttons on the card, and the
 * screen stays on while it's open. "Turn it around" flips it so the person across the table can read it.
 */
export function TableMode({ place, card, prompt, caption, onClose }: { place: Place; card: Card; prompt: string; caption: string; onClose: () => void }) {
  const [turned, setTurned] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useWakeLock();

  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <motion.div
      ref={ref}
      tabIndex={-1}
      className="table-mode"
      role="dialog"
      aria-modal="true"
      aria-label="The card, laid on the table"
      style={{ "--accent": ACCENT[place.id] } as React.CSSProperties}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.article className="table-card" animate={{ rotate: turned ? 180 : 0 }} transition={{ type: "spring", stiffness: 120, damping: 18 }}>
        <div className="table-card-art">
          {hasArt(card.id) ? (
            <Art id={card.id} sizes="(min-width: 600px) 360px, 70vw" className="vignette-art" eager />
          ) : (
            <Art id={`badge-${place.id}`} sizes="160px" className="vignette-stand-in" eager />
          )}
        </div>
        <div className="card-meta">
          <span>{place.name}</span>
          <Depth depth={card.depth} />
        </div>
        {card.kind && <p className="kind-tag">{KINDS[card.kind].label}</p>}
        <h2 className="table-prompt">{prompt}</h2>
        <p className="table-caption">{caption}</p>
      </motion.article>
      <div className="table-tools">
        <button className="btn btn-ghost" onClick={() => setTurned((t) => !t)} aria-pressed={turned}>
          Turn it around
        </button>
        <button className="btn btn-acorn" onClick={onClose}>
          Pick it up
        </button>
      </div>
    </motion.div>,
    document.body,
  );
}

/** Keeps the screen awake while mounted, where the browser allows it. It's let go when the page is hidden, so ask again on return. */
function useWakeLock() {
  useEffect(() => {
    if (!("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let live = true;
    const request = async () => {
      try {
        const l = await navigator.wakeLock.request("screen");
        if (live) lock = l;
        else l.release();
      } catch {
        /* low battery, or not allowed here: the card still works, the screen may just dim */
      }
    };
    const onVisible = () => document.visibilityState === "visible" && request();
    request();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", onVisible);
      lock?.release().catch(() => {});
    };
  }, []);
}
