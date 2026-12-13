import { STARTERS, type StarterId } from "../play";

/**
 * The kid's question starters. They're pictures with words, not buttons: something to point at and say,
 * so a kid who can't read yet can still ask the next question.
 */
export function Starters() {
  return (
    <ul className="starters" aria-label="Questions to ask">
      {STARTERS.map((s) => (
        <li key={s.id} className="starter">
          <StarterIcon id={s.id} />
          <span>{s.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** Small carved-looking pictures, drawn to match the acorn: ink strokes with one mustard fill. */
function StarterIcon({ id }: { id: StarterId }) {
  const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <svg className="starter-icon" viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
      {id === "why" && (
        <>
          <path {...stroke} d="M10.5 11.5c0-3.6 2.6-6 5.7-6 3.2 0 5.6 2.2 5.6 5.1 0 4.6-5.6 4.8-5.6 9.6" />
          <circle cx="16.2" cy="25.6" r="2.1" fill="var(--mustard)" stroke="currentColor" strokeWidth="1.6" />
        </>
      )}
      {id === "next" && (
        <>
          <ellipse cx="9" cy="21" rx="3.2" ry="4.4" fill="var(--mustard)" stroke="currentColor" strokeWidth="1.8" transform="rotate(-14 9 21)" />
          <ellipse cx="20" cy="11.5" rx="3.2" ry="4.4" fill="var(--mustard)" stroke="currentColor" strokeWidth="1.8" transform="rotate(-14 20 11.5)" />
          <path {...stroke} d="M23 22.5h6m-2.6-3 3 3-3 3" />
        </>
      )}
      {id === "feel" && (
        <path
          d="M16 27.5C9 22.6 4.5 18.4 4.5 12.6 4.5 8.9 7.3 6 10.8 6c2.3 0 4.1 1.2 5.2 3.1C17.1 7.2 18.9 6 21.2 6c3.5 0 6.3 2.9 6.3 6.6 0 5.8-4.5 10-11.5 14.9Z"
          fill="var(--mustard)"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}
      {id === "who" && (
        <>
          <circle cx="11" cy="11" r="4.2" fill="var(--mustard)" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="22" cy="12.5" r="3.6" {...stroke} />
          <path {...stroke} d="M3.8 27c.6-5.4 3.6-8.4 7.2-8.4s6.6 3 7.2 8.4M17.4 21.2c1.2-1.4 2.8-2.2 4.6-2.2 3.2 0 5.6 2.7 6.2 7.4" />
        </>
      )}
      {id === "more" && (
        <>
          <path {...stroke} d="M5.5 8.5h21v13H14l-5.5 4.5v-4.5h-3Z" />
          <circle cx="11" cy="15" r="1.8" fill="var(--mustard)" stroke="currentColor" strokeWidth="1.3" />
          <circle cx="16" cy="15" r="1.8" fill="var(--mustard)" stroke="currentColor" strokeWidth="1.3" />
          <circle cx="21" cy="15" r="1.8" fill="var(--mustard)" stroke="currentColor" strokeWidth="1.3" />
        </>
      )}
    </svg>
  );
}
