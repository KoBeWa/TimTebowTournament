import { MANAGER_COLORS } from "@/lib/constants";

// A short stretch of field: a yard line every 10 %, ground gained in the manager's colour, the ball spot in orange
export default function YardBar({ id, value, label, className = "" }: { id: string; value: number | null; label: string; className?: string }) {
  const p = value == null ? null : Math.min(1, Math.max(0, value)) * 100;
  return (
    <div role="img" aria-label={label} className={`relative h-6 overflow-hidden bg-paper-3 ${className}`}>
      {p != null && <span className="absolute inset-y-0 left-0" style={{ width: `${p}%`, background: MANAGER_COLORS[id] }} />}
      <span className="yardlines absolute inset-0 [--yard-line:var(--color-rule-2)]" />
      {p != null && <span className="absolute inset-y-0 w-[3px] bg-accent" style={{ left: `calc(${p}% - ${(p / 100) * 3}px)` }} />}
    </div>
  );
}
