import { useEffect } from "react";
import { hasArt } from "../art";
import { Acorn } from "./Acorn";
import { Art } from "./Art";

/**
 * The end of a sitting. One last, optional question to close on, then back to the map for next time.
 * Shows Hazel putting the acorn away, or Hearth Hollow's fireside scene until that picture is published.
 */
export function Goodnight({ onDone, people }: { onDone: () => void; people: number }) {
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);
  return (
    <div className="goodnight">
      <Art id={hasArt("hero-goodnight") ? "hero-goodnight" : "hero-you-and-me"} sizes="(min-width: 560px) 520px, 100vw" className="goodnight-art" eager />
      <div className="goodnight-body">
        <Acorn size={40} className="goodnight-acorn" />
        <h1 className="goodnight-title">
          <span className="misreg" data-text="The acorn is put away.">
            The acorn is put away.
          </span>
        </h1>
        <p className="goodnight-lede">One last one, if you like. {people > 2 ? "Everyone answers:" : "You both answer:"}</p>
        <p className="goodnight-question">What was your favorite answer today?</p>
        <button className="btn btn-acorn" onClick={onDone}>
          Back to the map
        </button>
      </div>
    </div>
  );
}
