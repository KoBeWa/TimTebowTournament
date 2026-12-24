// A figure with its label, on the open ground under a heavy line; several stand side by side in a grid
export default function StatTile({ label, value, hint, tone }: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: "positive" | "negative" | "gold";
}) {
  const color = tone === "positive" ? "text-ok" : tone === "negative" ? "text-bad" : tone === "gold" ? "text-gold" : "text-ink";
  return (
    <div className="min-w-0 border-t-2 border-ink pt-2.5">
      <div className="truncate text-sm text-muted">{label}</div>
      <div className={`score mt-1.5 truncate pb-0.5 text-2xl sm:text-3xl ${color}`}>{value}</div>
      {hint && <div className="mt-1 text-sm text-muted">{hint}</div>}
    </div>
  );
}
