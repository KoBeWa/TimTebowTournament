// Shown at once while a page loads, so a tap never looks ignored: a title, the field and a few rows, as most pages are built
export default function Loading() {
  return (
    <div role="status" aria-label="Lädt" className="space-y-10 motion-safe:animate-pulse">
      <div className="space-y-4">
        <div className="h-10 w-64 max-w-full rounded-[var(--radius-pill)] bg-rule sm:h-12" />
        <div className="h-4 w-96 max-w-full rounded-[var(--radius-pill)] bg-rule" />
      </div>
      <div className="relative h-48 overflow-hidden rounded-[var(--radius-card)] bg-rule sm:h-64">
        <div className="yardlines absolute inset-0 [--yard-line:var(--color-paper)]" />
      </div>
      <div className="border-t-2 border-rule-2">
        {["w-40", "w-28", "w-52", "w-32"].map((w) => (
          <div key={w} className="flex min-h-14 items-center gap-4 border-b border-rule">
            <div className="size-7 rounded-full bg-rule" />
            <div className={`h-3.5 rounded-[var(--radius-pill)] bg-rule ${w}`} />
            <div className="ml-auto h-3.5 w-12 rounded-[var(--radius-pill)] bg-rule" />
          </div>
        ))}
      </div>
    </div>
  );
}
