"use client";

import { useEffect, useRef } from "react";

// The one tab control of the site: a row of words on a line, the chosen one underlined in orange. `size="sm"` for filters inside a card.
export default function Tabs<T extends string | number>({ tabs, value, onChange, size = "md", label }: {
  tabs: readonly { key: T; label: React.ReactNode; count?: number }[];
  value: T;
  onChange: (key: T) => void;
  size?: "sm" | "md";
  label?: string;
}) {
  // Keep the selected tab in view when the strip is wider than the screen.
  // Only the strip scrolls: scrollIntoView would also move the page.
  const activeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const btn = activeRef.current;
    const strip = btn?.parentElement;
    if (!btn || !strip) return;
    strip.scrollLeft = btn.offsetLeft - (strip.clientWidth - btn.offsetWidth) / 2;
  }, [value]);

  const pad = size === "sm" ? "min-h-9 px-2.5 text-sm pointer-coarse:min-h-11" : "min-h-11 px-3 text-base sm:px-3.5";
  return (
    <div role="tablist" aria-label={label}
      className="no-scrollbar relative inline-flex max-w-full overflow-x-auto shadow-[inset_0_-1px_0_var(--color-rule-2)]"
      onKeyDown={(e) => {
        const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        const i = (tabs.findIndex((t) => t.key === value) + step + tabs.length) % tabs.length;
        onChange(tabs[i].key);
        (e.currentTarget.children[i] as HTMLElement | undefined)?.focus();
      }}>
      {tabs.map((t) => {
        const active = t.key === value;
        return (
          <button key={String(t.key)} ref={active ? activeRef : undefined} type="button" role="tab" aria-selected={active} tabIndex={active ? 0 : -1}
            onClick={() => onChange(t.key)}
            className={`${pad} shrink-0 whitespace-nowrap transition-colors focus-visible:outline-offset-[-3px] ${
              active ? "font-bold text-ink shadow-[inset_0_-4px_0_var(--color-accent)]" : "font-medium text-muted hover:text-ink"}`}>
            {t.label}
            {t.count !== undefined && <span className="ml-1.5 text-xs font-medium tabular-nums text-muted">{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
