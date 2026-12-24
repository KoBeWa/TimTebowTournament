"use client";

import { useEffect, useRef, useState } from "react";

// Headshot (team logo for a defense); the initials stay when there is none or it does not load
export default function PlayerFace({ name, headshot, dst }: { name: string; headshot?: string | null; dst?: boolean }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  // An image can fail before the page is interactive, then onError never fires
  useEffect(() => {
    if (ref.current?.complete && ref.current.naturalWidth === 0) queueMicrotask(() => setFailed(true));
  }, []);
  return (
    <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-paper-3 text-xs font-semibold text-muted sm:h-11 sm:w-11">
      {headshot && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element -- small remote headshots
        <img ref={ref} src={headshot} alt="" loading="lazy" onError={() => setFailed(true)}
          className={`h-full w-full ${dst ? "object-contain p-1" : "object-cover object-top"}`} />
      ) : (
        name.split(" ").map((w) => w[0]).slice(0, 2).join("")
      )}
    </span>
  );
}
