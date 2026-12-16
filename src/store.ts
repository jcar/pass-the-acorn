// Everything the app remembers lives in this device's localStorage, under one key: the kids,
// who's at the table, and which place tips were read.
import { useCallback, useEffect, useState } from "react";
import { AVATAR_NAMES, AVATARS, type Avatar } from "./art";
import type { Band } from "./data";
import type { Who } from "./play";

/**
 * A kid. Every kid at the table is one of these, so each has their own age and their own seen cards.
 * The name is optional, and the age is unset until someone picks it.
 */
export type Kid = { id: string; name: string; band: Band | null; avatar: Avatar; seen: string[] };

/** A seat at the table: a kid, or a grown-up with an optional name and an animal they may have chosen. */
export type SeatDef = { id: string; kind: "kid"; kidId: string } | { id: string; kind: "grownup"; name: string; avatar?: Avatar };
export type Saved = { kids: Kid[]; table: SeatDef[]; tipsRead: string[] };

export const MAX_SEATS = 6;
const KEY = "pass-the-acorn";

export const newId = () => Math.random().toString(36).slice(2, 9);
export const blankKid = (id: string, avatar: Avatar = "hazel"): Kid => ({ id, name: "", band: null, avatar, seen: [] });
/** The first-run table: one kid with no name or age yet, and one grown-up. */
export const firstTable = (): SeatDef[] => [
  { id: "kid", kind: "kid", kidId: "kid" },
  { id: "grownup", kind: "grownup", name: "" },
];
export const firstSaved = (): Saved => ({ kids: [blankKid("kid")], table: firstTable(), tipsRead: [] });

/**
 * Reads whatever is stored, including two older shapes. Before tables there was { band, activeKid }. Then a table
 * could hold one kid who was only an age ({ kind: "kid", band }); that kid is now a kid like any other, without a name.
 */
export function migrate(raw: unknown): Saved {
  if (!raw || typeof raw !== "object") return firstSaved();
  type OldSeat = SeatDef | { id: string; kind: "kid"; band: Band | null };
  const r = raw as { kids?: Kid[]; table?: OldSeat[]; tipsRead?: string[]; band?: Band | null; activeKid?: string | null };
  let kids: Kid[] = (Array.isArray(r.kids) ? r.kids : []).map((k) => ({ ...k, name: k.name ?? "", band: k.band ?? null, seen: Array.isArray(k.seen) ? k.seen : [] }));
  const tipsRead = Array.isArray(r.tipsRead) ? r.tipsRead : [];
  const freshId = (want: string) => (kids.some((k) => k.id === want) ? newId() : want);
  const addBlank = (want: string, band: Band | null = null) => {
    const kid = { ...blankKid(freshId(want)), band };
    kids = [...kids, kid];
    return kid.id;
  };
  const grownup: SeatDef = { id: "grownup", kind: "grownup", name: "" };
  let table: SeatDef[];
  if (Array.isArray(r.table) && r.table.length) {
    table = r.table.flatMap((s): SeatDef[] => {
      if (s.kind === "grownup") return [s];
      if ("kidId" in s) return kids.some((k) => k.id === s.kidId) ? [s] : [];
      return [{ id: s.id, kind: "kid", kidId: addBlank(s.id, s.band) }];
    });
    if (!table.some((s) => s.kind === "kid")) table = [{ id: newId(), kind: "kid", kidId: addBlank("kid") }, ...table];
  } else if (r.activeKid && kids.some((k) => k.id === r.activeKid)) {
    table = [{ id: "kid", kind: "kid", kidId: r.activeKid }, grownup];
  } else {
    table = [{ id: "kid", kind: "kid", kidId: addBlank("kid", r.band ?? null) }, grownup];
  }
  // A kid with no name who isn't at the table is nobody anyone could bring back.
  const seated = new Set(table.flatMap((s) => (s.kind === "kid" ? [s.kidId] : [])));
  kids = kids.filter((k) => k.name.trim() || seated.has(k.id));
  return { kids, table, tipsRead };
}

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? migrate(JSON.parse(raw)) : firstSaved();
  } catch {
    return firstSaved();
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
    setSaved(firstSaved());
  }, []);
  return { saved, update, forgetEverything };
}

// ---------- Players: the table as the game sees it ----------

/**
 * Someone at the table. `label` goes under their picture ("Maya", "Kid", "Grown-up"); `called` is how a sentence
 * names them ("Maya", "the kid", "the grown-up"), so two-person play reads exactly as it always has.
 */
export type Player = { id: string; kind: Who; label: string; called: string; avatar: Avatar; band: Band | null; kid: Kid | null };

// The badger first, then the owl, as the two-person game always had it; the rest only for bigger tables.
const GROWNUP_AVATARS = (["bramble", "olwen", "thistle", "fern", "pip", "hazel"] as const).filter((a) => AVATARS.includes(a));

export function playersOf(saved: Pick<Saved, "kids" | "table">): Player[] {
  const kidOf = (seat: SeatDef) => (seat.kind === "kid" ? saved.kids.find((k) => k.id === seat.kidId) : undefined);
  const seatedKids = saved.table.flatMap((s) => kidOf(s) ?? []);
  // A grown-up who hasn't chosen an animal gets the next grown-up animal nobody at the table has.
  const taken = new Set<Avatar>([...seatedKids.map((k) => k.avatar), ...saved.table.flatMap((s) => (s.kind === "grownup" && s.avatar ? [s.avatar] : []))]);
  const free = GROWNUP_AVATARS.filter((a) => !taken.has(a));
  let auto = 0;
  let unnamed = 0;
  const animalCount = new Map<Avatar, number>();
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
        avatar: seat.avatar ?? free[auto++ % (free.length || 1)] ?? GROWNUP_AVATARS[0] ?? AVATARS[0],
        band: null,
        kid: null,
      });
      continue;
    }
    const kid = kidOf(seat);
    if (!kid) continue;
    const name = kid.name.trim();
    let label = name;
    let called = name;
    if (!name && seatedKids.length === 1) {
      label = "Kid";
      called = "the kid";
    } else if (!name) {
      // Several kids and this one has no name: they go by their animal ("Fox", then "Fox 2").
      const n = (animalCount.get(kid.avatar) ?? 0) + 1;
      animalCount.set(kid.avatar, n);
      const animal = AVATAR_NAMES[kid.avatar];
      label = n === 1 ? animal : `${animal} ${n}`;
      called = `the ${label.toLowerCase()}`;
    }
    players.push({ id: seat.id, kind: "kid", label, called, avatar: kid.avatar, band: kid.band, kid });
  }
  return players;
}

/** A table can play once it has a kid whose age is known and a grown-up. */
export const tableReady = (players: Player[]) => players.some((p) => p.kind === "kid" && p.band) && players.some((p) => p.kind === "grownup");

/** What's still missing before the table can play, in words for the setup sheet; null when nothing is. */
export function missing(players: Player[]): string | null {
  const kids = players.filter((p) => p.kind === "kid");
  if (!kids.length) return "Add a kid to play.";
  if (!players.some((p) => p.kind === "grownup")) return "Add a grown-up to play.";
  const noAge = kids.find((p) => !p.band);
  if (noAge) return kids.length === 1 && !noAge.kid?.name.trim() ? "Pick the kid’s age to start." : `Pick an age for ${noAge.label}.`;
  return null;
}

/** The kids in seat order: they take turns picking. */
export const pickers = (players: Player[]) => players.filter((p) => p.kind === "kid" && p.band);
