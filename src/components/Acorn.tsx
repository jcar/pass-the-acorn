/** The acorn, carved like the rest of the art: a hatched cap and a nut with one gouge line. */
export function Acorn({ size = 28, empty = false, className }: { size?: number; empty?: boolean; className?: string }) {
  if (empty) {
    return (
      <svg className={className} width={size} height={size * 1.125} viewBox="0 0 32 36" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" opacity="0.45">
          <path d="M7 15c0 10 5 17.5 9 18.5 4-1 9-8.5 9-18.5" />
          <path d="M3.5 15C3.5 8.5 9 5.5 16 5.5S28.5 8.5 28.5 15Z" />
          <path d="M16 5.5c0-2 1-3.4 3-4" strokeLinecap="round" />
        </g>
      </svg>
    );
  }
  return (
    <svg className={className} width={size} height={size * 1.125} viewBox="0 0 32 36" aria-hidden="true">
      <path d="M7 15c0 10 5 17.5 9 18.5 4-1 9-8.5 9-18.5Z" fill="#d6a23a" stroke="#2a2118" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M11.5 19c.3 5.5 2 9.5 4.2 11.8" fill="none" stroke="#f6ecd2" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M3.5 15C3.5 8.5 9 5.5 16 5.5S28.5 8.5 28.5 15Z" fill="#7a4524" stroke="#2a2118" strokeWidth="1.6" strokeLinejoin="round" />
      <g stroke="#3b2414" strokeWidth="1.1" strokeLinecap="round">
        <path d="M8 13.5l3-4.5M12.5 13.5l3-5.5M17 13.5l3-5.5M21.5 13.5l2.6-4" />
      </g>
      <path d="M16 5.5c0-2 1-3.4 3-4" fill="none" stroke="#2a2118" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/** Depth shown as one to three acorns. */
export function Depth({ depth, size = 16 }: { depth: number; size?: number }) {
  return (
    <span className="depth" role="img" aria-label={`Depth ${depth} of 3`}>
      {[1, 2, 3].map((n) => (
        <Acorn key={n} size={size} empty={n > depth} />
      ))}
    </span>
  );
}
