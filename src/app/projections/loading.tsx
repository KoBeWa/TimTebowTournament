// Shown at once while the page loads: a skeleton in the shape of the chart
export default function Loading() {
  return (
    <div role="status" aria-label="Lädt" className="motion-safe:animate-pulse space-y-8">
      <div className="space-y-3">
        <div className="h-10 w-64 bg-surface-3" />
        <div className="h-4 w-80 max-w-full bg-surface-3" />
      </div>
      <div className="h-11 w-72 max-w-full border-b border-rule-2" />
      <div className="border-t-2 border-ink">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex h-12 items-center gap-4 border-b border-rule">
            <div className="h-4 w-24 bg-surface-3" />
            <div className="h-6 flex-1 bg-surface-3" />
          </div>
        ))}
      </div>
    </div>
  );
}
