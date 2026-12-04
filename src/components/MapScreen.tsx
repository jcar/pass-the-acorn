import { motion } from "motion/react";
import { useEffect } from "react";
import { MAP_SPOTS, PLACES, type Place } from "../data";
import { Art } from "./Art";

type Props = { onOpen: (p: Place) => void; onAbout: () => void; onHelp: () => void; who: React.ReactNode };

export function MapScreen({ onOpen, onAbout, onHelp, who }: Props) {
  // Coming back from a long page shouldn't land halfway down the map.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);
  const surprise = () => onOpen(PLACES[Math.floor(Math.random() * PLACES.length)]);
  return (
    <div className="map-screen">
      <header className="map-head">
        <h1 className="title" aria-label="Pass the Acorn">
          <span className="misreg" data-text="Pass the Acorn">Pass the Acorn</span>
        </h1>
        <p className="map-sub">Pick a place in the wood.</p>
        <p className="map-links">
          <button className="about-link" onClick={onAbout}>
            How it works, and why
          </button>
          <button className="about-link" onClick={onHelp}>
            Need help?
          </button>
        </p>
      </header>

      <div className="map">
        <Art id="map" sizes="(min-width: 560px) 520px, 100vw" className="map-art" eager />
        {PLACES.map((p, i) => {
          const spot = MAP_SPOTS[p.id];
          return (
            <motion.button
              key={p.id}
              className="spot"
              style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
              onClick={() => onOpen(p)}
              initial={{ opacity: 0, scale: 0.6, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: 0.15 + (PLACES.length - i) * 0.05, type: "spring", stiffness: 260, damping: 18 }}
              whileHover={{ scale: 1.06, rotate: -2 }}
              whileTap={{ scale: 0.95 }}
            >
              <Art id={`badge-${p.id}`} sizes="120px" className="spot-badge" eager />
              <span className="spot-tag">{p.place}</span>
            </motion.button>
          );
        })}
      </div>

      <nav className="dock" aria-label="Table">
        {who}
        <button className="btn btn-acorn" onClick={surprise}>
          Surprise me
        </button>
      </nav>
    </div>
  );
}
