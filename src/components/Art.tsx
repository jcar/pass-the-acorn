import { artSrc } from "../art";

/** A published image with srcset; renders nothing if the art hasn't shipped yet. */
export function Art({ id, sizes, className, alt = "", eager }: { id: string; sizes: string; className?: string; alt?: string; eager?: boolean }) {
  const a = artSrc(id);
  if (!a) return null;
  return (
    <img
      className={className}
      src={a.src}
      srcSet={a.srcSet}
      sizes={sizes}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      style={{ aspectRatio: String(a.ratio) }}
      draggable={false}
    />
  );
}
