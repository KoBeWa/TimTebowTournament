"use client";

export const OPEN_SEARCH = "ttt:search";

/** A button anywhere on the site that opens the search palette of the header */
export default function OpenSearch({ className = "btn", children }: { className?: string; children: React.ReactNode }) {
  return <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_SEARCH))}>{children}</button>;
}
