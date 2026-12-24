"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Share2, X } from "lucide-react";
import Chooser from "./Chooser";
import { CARDS, ownColors, shareText } from "./cards";
import type { Review } from "./data";

// The story lives in the address (?m=Benni&k=3), so every card can be linked. Native history calls
// keep useSearchParams in step without another request to the server.
export default function Story({ reviews }: { reviews: Record<string, Review> }) {
  const params = useSearchParams();
  // only the managers, not what every object carries ("toString", "constructor")
  const m = params.get("m") ?? "";
  const review = Object.hasOwn(reviews, m) ? reviews[m] : undefined;
  // after closing, the focus goes back to that manager's helmet
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (review) { last.current = review.id; return; }
    if (!last.current) return;
    document.querySelector<HTMLElement>(`a[href="/rueckblick?m=${last.current}"]`)?.focus();
    last.current = null;
  }, [review]);
  if (!review) return <Chooser />;
  const k = Math.min(CARDS.length, Math.max(1, Math.floor(Number(params.get("k"))) || 1));
  return <Player review={review} index={k - 1} />;
}

const noSubscribe = () => () => {};

function Player({ review, index }: { review: Review; index: number }) {
  const { title, tone, Card } = CARDS[index];
  const last = index === CARDS.length - 1;
  const dialog = useRef<HTMLDialogElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const canShare = useSyncExternalStore(noSubscribe, () => typeof navigator.share === "function", () => false);
  const [shareFailed, setShareFailed] = useState(false);

  const go = useCallback((i: number) => {
    if (i < 0 || i >= CARDS.length) return;
    window.history.replaceState(null, "", `?m=${review.id}&k=${i + 1}`);
  }, [review.id]);
  const close = () => window.history.pushState(null, "", window.location.pathname);

  // A modal dialog keeps focus and screen readers inside the story
  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    next.current?.focus({ preventScroll: true });
    const root = document.documentElement;
    root.style.overflow = "hidden";
    return () => { root.style.overflow = ""; };
  }, []);
  useEffect(() => { body.current?.scrollTo(0, 0); }, [index]);
  // Arrow keys work wherever the focus is, also after the button that had it was disabled
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
      e.preventDefault();
      go(index + (e.key === "ArrowRight" ? 1 : -1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index]);

  const share = async () => {
    setShareFailed(false);
    try {
      await navigator.share({ title: `Die Saison von ${review.id}`, text: shareText(review), url: window.location.href });
    } catch (e) {
      if ((e as Error).name !== "AbortError") setShareFailed(true);
    }
  };

  const round = "flex h-12 min-w-12 items-center justify-center gap-1.5 rounded-[var(--radius-card)] border-2 border-current font-bold disabled:!opacity-30";

  return (
    <dialog ref={dialog} className="rb-dialog" aria-label={`Die Saison von ${review.id}`}
      onCancel={(e) => { e.preventDefault(); close(); }}>
      <div className={`rb-card rb-${tone} flex h-dvh flex-col`} style={ownColors(review.id)}>
        <div className="mx-auto w-full max-w-5xl px-4 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-8">
          <ol className="flex gap-1" aria-label="Fortschritt">
            {CARDS.map((c, i) => (
              <li key={c.title} className="flex-1">
                <button type="button" onClick={() => go(i)} aria-label={`Karte ${i + 1}: ${c.title}`} aria-current={i === index ? "step" : undefined}
                  className="flex h-8 w-full items-center pointer-coarse:h-11">
                  <span className={`h-1.5 w-full rounded-full border border-current ${i <= index ? "bg-current" : ""}`} />
                </button>
              </li>
            ))}
          </ol>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-bold">{review.id}, {title}</p>
            <button type="button" onClick={close} aria-label="Rückblick schließen" className="-mr-2 flex h-11 w-11 items-center justify-center">
              <X size={26} aria-hidden />
            </button>
          </div>
        </div>

        {/* tap the left third to go back, anywhere else to go on; swipe works too */}
        <div ref={body} className="min-h-0 flex-1 touch-pan-y overflow-y-auto overflow-x-hidden"
          onPointerDown={(e) => { start.current = { x: e.clientX, y: e.clientY }; swiped.current = false; }}
          onPointerUp={(e) => {
            if (!start.current) return;
            const dx = e.clientX - start.current.x, dy = e.clientY - start.current.y;
            start.current = null;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { swiped.current = true; go(index + (dx < 0 ? 1 : -1)); }
          }}
          onClick={(e) => {
            if (swiped.current || (e.target as HTMLElement).closest("a, button") || window.getSelection()?.toString()) return;
            go(index + (e.clientX < window.innerWidth / 3 ? -1 : 1));
          }}>
          <div className="flex min-h-full" aria-live="polite" aria-atomic="true">
            <div key={`${review.id}-${index}`} className="rb-step mx-auto flex w-full max-w-5xl items-center px-4 py-5 sm:px-8">
              <span className="sr-only">Karte {index + 1} von {CARDS.length}, {title}.</span>
              <Card r={review} />
            </div>
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 sm:px-8 sm:pb-6">
          <button type="button" className={round} onClick={() => go(index - 1)} disabled={index === 0} aria-label="Zurück">
            <ChevronLeft size={24} aria-hidden />
          </button>
          <span aria-hidden className="text-sm font-bold tabular-nums">{index + 1} von {CARDS.length}</span>
          <div className="ml-auto flex items-center gap-3">
            {shareFailed && <span role="alert" className="text-sm">Teilen ging nicht.</span>}
            {last && canShare && (
              <button type="button" className={`${round} px-4`} onClick={share}><Share2 size={18} aria-hidden />Teilen</button>
            )}
            <button ref={next} type="button" className={`${round} px-5`} onClick={() => (last ? close() : go(index + 1))}>
              {last ? "Noch jemand" : "Weiter"}{!last && <ChevronRight size={22} aria-hidden />}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
