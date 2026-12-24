// Shown at once while the page loads: a skeleton in the page's shape
export default function Loading() {
  return (
    <div role="status" aria-label="Lädt" className="space-y-6 motion-safe:animate-pulse">
      <div className="space-y-4">
        <div className="h-10 w-72 max-w-full rounded-[var(--radius-pill)] bg-rule sm:h-12" />
        <div className="h-4 w-96 max-w-full rounded-[var(--radius-pill)] bg-rule" />
      </div>
      <div className="h-11 w-72 max-w-full border-b border-rule-2" />
      <div className="relative h-96 overflow-hidden rounded-[var(--radius-card)] bg-rule">
        <div className="absolute inset-x-3 top-1/4 h-1 bg-paper" />
      </div>
    </div>
  );
}
