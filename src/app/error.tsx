"use client"; // Error boundaries must be Client Components

import Link from "next/link";
import { useEffect } from "react";
import OpenSearch from "@/components/search/OpenSearch";

export default function Error({ error, unstable_retry }: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => { console.error(error); }, [error]);

  return (
    <section className="turf -mx-4 -mt-7 overflow-hidden sm:mx-0 sm:mt-0">
      {/* A penalty flag on the field: play stops, then goes on */}
      <svg viewBox="0 0 800 260" className="h-44 w-full overflow-hidden sm:h-60" role="img" aria-label="Eine gelbe Flagge liegt auf dem Feld">
        {Array.from({ length: 30 }, (_, i) => -800 + i * 80).map((x) => <path key={x} d={`M${x} 0V260`} stroke="var(--color-chalk)" strokeOpacity="0.35" strokeWidth="2" />)}
        <path d="M-800 96H1600M-800 170H1600" stroke="var(--color-chalk)" strokeOpacity="0.5" strokeWidth="8" strokeDasharray="2 14" />
        <path d="M290 40Q380 20 424 150" fill="none" stroke="var(--color-chalk)" strokeWidth="3" strokeDasharray="3 10" strokeLinecap="round" />
        <path d="M424 156c22-22 44-8 70-26-6 24 6 34 14 56-28-6-36 16-66 8 6-14-8-24-18-38Z" fill="#ffd21f" />
        <circle cx="426" cy="160" r="13" fill="#ffd21f" stroke="var(--color-turf-deep)" strokeWidth="3" />
      </svg>
      <div className="px-4 pb-7 pt-5 sm:px-8 sm:pb-9">
        <h1 className="display-title text-3xl sm:text-5xl">Flagge auf dem Feld</h1>
        <p className="mt-3 max-w-[58ch] text-base text-muted">
          Die Seite konnte nicht geladen werden. Meist ist das eine kurze Störung der Datenbank, und der zweite Versuch klappt.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={() => unstable_retry()}>Erneut versuchen</button>
          <Link href="/" className="btn">Zur Startseite</Link>
          <OpenSearch>Etwas suchen</OpenSearch>
        </div>
      </div>
    </section>
  );
}
