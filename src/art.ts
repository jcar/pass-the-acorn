import manifest from "./art.json";

type Entry = { widths: number[]; ratio: number };
const art = manifest as Record<string, Entry>;
const base = `${import.meta.env.BASE_URL}art/`;

export const hasArt = (id: string) => id in art;

/** src, srcSet and aspect ratio for a published image, or null if it hasn't been published. */
export function artSrc(id: string) {
  const e = art[id];
  if (!e) return null;
  const url = (w: number) => `${base}${id}-${w}.webp`;
  return {
    src: url(e.widths[0]),
    srcSet: e.widths.map((w) => `${url(w)} ${w}w`).join(", "),
    ratio: e.ratio,
  };
}

export const AVATARS = ["hazel", "fern", "pip", "olwen", "bramble"] as const;
export type Avatar = (typeof AVATARS)[number];
export const AVATAR_NAMES: Record<Avatar, string> = {
  hazel: "Squirrel",
  fern: "Fox",
  pip: "Mouse",
  olwen: "Owl",
  bramble: "Badger",
};
