"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { THEME_KEY } from "./theme";

const read = () => document.documentElement.dataset.theme ?? "day";
const subscribe = (cb: () => void) => {
  const o = new MutationObserver(cb);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => o.disconnect();
};

// Day game or night game
export default function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, read, () => "day");
  const night = theme === "night";
  const flip = () => {
    const next = night ? "day" : "night";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(THEME_KEY, next); } catch { /* private window: the choice lasts for this page */ }
  };
  return (
    <button type="button" onClick={flip} aria-label={night ? "Flutlicht aus, helles Design" : "Flutlicht an, dunkles Design"} title={night ? "Flutlicht aus" : "Flutlicht an"}
      className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-pill)] text-chalk hover:bg-turf-2">
      {night ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
    </button>
  );
}
