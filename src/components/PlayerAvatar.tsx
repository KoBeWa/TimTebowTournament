"use client";

import { useCallback, useState } from "react";

type Face = { headshot: string | null; player_name: string; position: string | null };

// The league's image host scales on request; if that variant fails the stored address is tried as it is
const sized = (url: string, width: number) =>
  url.includes("static.www.nfl.com") ? url.replace("f_auto,q_auto", `f_auto,q_auto,w_${width},c_limit`) : url;

const letters = (p: Face) => p.player_name.split(" ").map((w) => w[0]).slice(0, 2).join("");
const initials = (p: Face) => (p.position === "DST" || p.position === "DEF" ? "DST" : letters(p));

/** The address to try next, null once everything failed */
function useHeadshot(url: string | null, width: number) {
  const [failed, setFailed] = useState<{ url: string; n: number }>({ url: "", n: 0 });
  const list = url ? [...new Set([sized(url, width), url])] : [];
  const src = list[failed.url === url ? failed.n : 0] ?? null;
  const onError = useCallback(() => {
    if (url) setFailed((f) => ({ url, n: f.url === url ? f.n + 1 : 1 }));
  }, [url]);
  // A server-rendered image can fail before React listens for it
  const ref = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth === 0) onError();
  }, [onError]);
  return { src, ref, onError };
}

/** Round headshot for rows, or the player's initials */
export default function PlayerAvatar({ p, size = 36 }: { p: Face; size?: number }) {
  const { src, ref, onError } = useHeadshot(p.headshot, size * 3);
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- remote headshots with a fallback chain
      <img key={src} ref={ref} src={src} alt="" width={size} height={size} loading="lazy" onError={onError}
        className="shrink-0 rounded-full bg-paper-3 object-cover object-top" style={{ width: size, height: size }} />
    );
  }
  return (
    <span aria-hidden className="flex shrink-0 items-center justify-center rounded-full border border-rule bg-paper-3 text-xs font-semibold text-muted"
      style={{ width: size, height: size }}>
      {initials(p)}
    </span>
  );
}

/** The cut-out photo standing on a coloured block; the block gives size and colour, the fallback the initials in its text colour */
export function PlayerCutout({ p, className = "", textClass = "text-5xl", eager }: { p: Face; className?: string; textClass?: string; eager?: boolean }) {
  const { src, ref, onError } = useHeadshot(p.headshot, 480);
  return (
    <span aria-hidden className={`flex items-end justify-center overflow-hidden ${className}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote headshots with a fallback chain
        <img key={src} ref={ref} src={src} alt="" loading={eager ? "eager" : "lazy"} onError={onError}
          className="h-full w-full object-contain object-bottom" />
      ) : (
        <span className={`display-title self-center ${textClass}`}>{letters(p)}</span>
      )}
    </span>
  );
}
