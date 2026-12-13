// Everything the app remembers lives in this device's localStorage, under one key: the kids' profiles,
// who's at the table, and which place tips were read.
import { useCallback, useEffect, useState } from "react";
import { AVATARS, type Avatar } from "./art";
import type { Band } from "./data";
import type { Who } from "./play";

export type Kid = { id: string; name: string; band: Band; avatar: Avatar; seen: string[] };

/**
 * A seat at the table: a kid with a profile, the one kid without a profile (just an age band), or a grown-up
 * with an optional nickname. The first-run table is one unnamed kid and one grown-up.
 */
export type SeatDef =
  | { id: string; kind: "kid"; kidId: string }
  | { id: string; kind: "kid"; band: Band | null }
  | { id: string; kind: "grownup"; name: string };
export type Saved = { kids: Kid[]; table: SeatDef[]; tipsRead: string[] };

export const MAX_SEATS = 6;
const KEY = "pass-the-acorn";

export const newId = () => Math.random().toString(36).slice(2, 9);
export const firstTable = (): SeatDef[] => [
  { id: "kid", kind: "kid", band: null },
  { id: "grownup", kind: "grownup", name: "" },
];
const EMPTY: Saved = { kids: [], table: firstTable(), tipsRead: [] };

/**
 * Reads whatever is stored, including the shape before tables existed ({ band, activeKid }), which becomes
 * the same two-seat table it always meant: that kid, or a kid of that age, and one grown-up.
 */
export function migrate(raw: unknown): Saved {
  if (!raw || typeof raw !== "object") return EMPTY;
  const r = raw as Partial<Saved> & { band?: Band | null; activeKid?: string | null };
  const kids = Array.isArray(r.kids) ? r.kids : [];
  const tipsRead = Array.isArray(r.tipsRead) ? r.tipsRead : [];
  let table: SeatDef[];
  if (Array.isArray(r.table) && r.table.length) {
    table = r.table.filter((s) => !("kidId" in s) || kids.some((k) => k.id === s.kidId));
  } else if (r.activeKid && kids.some((k) => k.id === r.activeKid)) {
    table = [{ id: "kid", kind: "kid", kidId: r.activeKid }, { id: "grownup", kind: "grownup", name: "" }];
  } else if (r.band) {
    table = [{ id: "kid", kind: "kid", band: r.band }, { id: "grownup", kind: "grownup", name: "" }];
  } else {
    table = firstTable();
  }
  return { kids, table, tipsRead };
}

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? migrate(JSON.parse(raw)) : EMPTY;
  } catch {
    return EMPTY;
  }
}

export function useSaved() {
  const [saved, setSaved] = useState<Saved>(load);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(saved));
    } catch {
      /* private mode or storage full: the app still works, it just won't remember */
    }
  }, [saved]);

  const update = useCallback((fn: (s: Saved) => Saved) => setSaved(fn), []);
  const forgetEverything = useCallback(() => {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    setSaved(EMPTY);
  }, []);
  return { saved, update, forgetEverything };
}

// ---------- Players: the table as the game sees it ----------

/**
 * Someone at the table. `label` goes under their picture ("Kid", "Maya", "Grown-up"); `called` is how a sentence
 * names them ("the kid", "Maya", "the grown-up"), so two-person play reads exactly as it always has.
 */
export type Player = { id: string; kind: Who; label: string; called: string; avatar: Avatar; band: Band | null; kid: Kid | null };

// The badger first, then the owl, as the two-person game always had it; the rest only for bigger tables.
const GROWNUP_AVATARS = (["bramble", "olwen", "thistle", "fern", "pip", "hazel"] as const).filter((a) => AVATARS.includes(a));

export function playersOf(saved: Pick<Saved, "kids" | "table">): Player[] {
  const kidOf = (seat: SeatDef) => ("kidId" in seat ? saved.kids.find((k) => k.id === seat.kidId) : undefined);
  // Grown-ups get the grown-up animals first, skipping any a kid at the table already has.
  const kidAvatars = new Set(saved.table.filter((s) => s.kind === "kid").map((s) => kidOf(s)?.avatar ?? "hazel"));
  const free = GROWNUP_AVATARS.filter((a) => !kidAvatars.has(a));
  let grownups = 0;
  let unnamed = 0;
  const players: Player[] = [];
  for (const seat of saved.table) {
    if (seat.kind === "grownup") {
      const name = seat.name.trim();
      const n = name ? 0 : ++unnamed;
      players.push({
        id: seat.id,
        kind: "grownup",
        label: name || (n === 1 ? "Grown-up" : `Grown-up ${n}`),
        called: name || (n === 1 ? "the grown-up" : `grown-up ${n}`),
        avatar: free[grownups++ % free.length] ?? AVATARS[0],
        band: null,
        kid: null,
      });
    } else if ("kidId" in seat) {
      const kid = kidOf(seat);
      if (kid) players.push({ id: seat.id, kind: "kid", label: kid.name, called: kid.name, avatar: kid.avatar, band: kid.band, kid });
    } else {
      players.push({ id: seat.id, kind: "kid", label: "Kid", called: "the kid", avatar: "hazel", band: seat.band, kid: null });
    }
  }
  return players;
}

/** A table can play once it has a kid whose age is known and a grown-up. */
export const tableReady = (players: Player[]) => players.some((p) => p.kind === "kid" && p.band) && players.some((p) => p.kind === "grownup");

/** The kids in seat order: they take turns picking. */
export const pickers = (players: Player[]) => players.filter((p) => p.kind === "kid" && p.band);
