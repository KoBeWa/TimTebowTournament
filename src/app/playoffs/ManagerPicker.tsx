"use client";

import Helmet from "@/components/manager/Helmet";

// Pick one manager by helmet; the same control for every view that asks "whose paths?"
export default function ManagerPicker({ ids, value, onChange, label = "Manager" }: {
  ids: string[]; value: string; onChange: (id: string) => void; label?: string;
}) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-4 gap-2 sm:flex sm:flex-wrap">
      {ids.map((id) => {
        const on = id === value;
        return (
          <button key={id} type="button" aria-pressed={on} onClick={() => onChange(id)}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-pill)] border px-2 text-sm sm:px-3 ${
              on ? "border-accent bg-paper-2 font-bold shadow-[inset_0_-4px_0_var(--color-accent)]" : "border-rule-2 font-medium text-muted hover:border-ink hover:text-ink"}`}>
            <Helmet id={id} size={22} className="max-sm:hidden" />
            {id}
          </button>
        );
      })}
    </div>
  );
}
