import { useEffect } from "react";
import { Acorn } from "./Acorn";
import { Art } from "./Art";

/**
 * The end of a sitting. One last, optional question to close on, then back to the map for next time.
 * Uses Hearth Hollow's fireside scene until a picture of Hazel putting the acorn away is drawn.
 */
export function Goodnight({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);
  return (
    <div className="goodnight">
      <Art id="hero-you-and-me" sizes="(min-width: 560px) 520px, 100vw" className="goodnight-art" eager />
      <div className="goodnight-body">
        <Acorn size={40} className="goodnight-acorn" />
        <h1 className="goodnight-title">
          <span className="misreg" data-text="The acorn is put away.">
            The acorn is put away.
          </span>
        </h1>
        <p className="goodnight-lede">One last one, if you like. You both answer:</p>
        <p className="goodnight-question">What was your favorite answer today?</p>
        <button className="btn btn-acorn" onClick={onDone}>
          Back to the map
        </button>
      </div>
    </div>
  );
}
