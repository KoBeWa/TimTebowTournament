"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { OPEN_SEARCH } from "./OpenSearch";
import SearchDialog from "./SearchDialog";

const noop = () => () => {};
const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform);

const typing = (el: Element | null) =>
  !!el && (el.matches("input, textarea, select") || (el as HTMLElement).isContentEditable);

export default function SearchPalette() {
  // The open palette belongs to the page it was opened on, so any navigation closes it
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const mac = useSyncExternalStore(noop, isMac, () => false);
  const close = useCallback(() => setOpenOn(null), []);

  useEffect(() => {
    const show = () => setOpenOn(window.location.pathname);
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpenOn((v) => (v === null || v !== window.location.pathname ? window.location.pathname : null));
      } else if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !typing(document.activeElement)) {
        e.preventDefault();
        show();
      }
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_SEARCH, show);
    return () => { document.removeEventListener("keydown", onKey); window.removeEventListener(OPEN_SEARCH, show); };
  }, []);

  return (
    <>
      <button type="button" onClick={() => setOpenOn(pathname)} aria-haspopup="dialog" aria-expanded={open} aria-label="Suche"
        aria-keyshortcuts="Control+K Meta+K /"
        className="flex size-11 items-center justify-center gap-2 rounded-[var(--radius-pill)] text-chalk transition-colors hover:bg-turf-2 focus-visible:outline-offset-[-3px] lg:h-10 lg:w-auto lg:border lg:border-chalk-2 lg:px-3 lg:hover:border-chalk">
        <Search size={20} aria-hidden />
        <span className="hidden text-sm font-semibold lg:inline">Suche</span>
        <kbd className="ml-6 hidden font-sans text-xs text-chalk-2 lg:inline">{mac ? "⌘ K" : "Strg K"}</kbd>
      </button>
      {open && createPortal(<SearchDialog onClose={close} />, document.body)}
    </>
  );
}
