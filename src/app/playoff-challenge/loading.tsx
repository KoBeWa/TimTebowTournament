// Shown at once while the page loads: a skeleton in the page's shape
export default function Loading() {
  return (
    <div role="status" aria-label="Lädt" className="motion-safe:animate-pulse motion-reduce:animate-none space-y-6">
      <div className="space-y-3">
        <div className="h-9 w-64 rounded-[var(--radius-pill)] bg-surface-2" />
        <div className="h-4 w-96 max-w-full rounded-[var(--radius-pill)] bg-surface-2" />
      </div>
      <div className="h-11 w-72 max-w-full rounded-[var(--radius-pill)] border border-border bg-paper-3" />
      <ul className="cell max-w-3xl divide-y divide-border-light">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} className="flex min-h-16 items-center gap-4 px-4 py-2">
            <div className="h-3 w-10 rounded-sm bg-surface-2" />
            <div className="size-12 rounded-[6px] bg-surface-2" />
            <div className="space-y-2">
              <div className="h-3 w-36 rounded-sm bg-surface-2" />
              <div className="h-3 w-24 rounded-sm bg-surface-2" />
            </div>
            <div className="ml-auto h-3 w-12 rounded-sm bg-surface-2" />
          </li>
        ))}
      </ul>
    </div>
  );
}
