// Everything the app remembers lives in this device's localStorage, under one key.
// Without profiles, only the last age band and which place tips were read are kept.
import { useCallback, useEffect, useState } from "react";
import type { Avatar } from "./art";
import type { Band } from "./data";

export type Kid = { id: string; name: string; band: Band; avatar: Avatar; seen: string[] };
export type Saved = { band: Band | null; kids: Kid[]; activeKid: string | null; tipsRead: string[] };

const KEY = "pass-the-acorn";
const EMPTY: Saved = { band: null, kids: [], activeKid: null, tipsRead: [] };

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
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

export const activeKidOf = (s: Saved) => s.kids.find((k) => k.id === s.activeKid) ?? null;
export const bandOf = (s: Saved): Band | null => activeKidOf(s)?.band ?? s.band;
