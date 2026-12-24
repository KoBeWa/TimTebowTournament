"use client";

import { useState } from "react";
import Tabs from "@/components/ui/Tabs";
import Stars from "@/components/manager/Stars";
import { ChampionCup, Icon, PlaceMedal, type IconName } from "../icons";
import StickerHelmet from "./StickerHelmet";

type Time = { year: number; week: number | null; value: string | null };
export type TrophyCard = { key: string; title: string; icon: IconName; description: string; times: Time[] };
export type Group = { key: string; label: string; cards: TrophyCard[] };

const when = (t: Time) => (t.week ? `${t.year} Woche ${t.week}` : String(t.year));

export default function Shelf({ name, groups, total, positive, blunders, gold, silver, bronze }: {
  name: string; groups: Group[]; total: number; positive: number; blunders: number;
  gold: number[]; silver: number[]; bronze: number[];
}) {
  const [tab, setTab] = useState(groups[0]?.key ?? "");
  const group = groups.find((g) => g.key === tab);
  const stickers = groups.filter((g) => g.key !== "blunders")
    .flatMap((g) => g.cards.flatMap((c) => c.times.map((_, i) => ({ id: `${c.key}-${i}`, icon: c.icon, group: g.key }))));

  return (
    <div className="space-y-10">
      <section className="turf -mx-4 px-4 py-6 [--bronze-metal:color-mix(in_oklab,var(--color-bronze)_45%,#ffb27a)] [--detail:var(--color-turf)] [--silver-metal:var(--color-chalk-2)] sm:mx-0 sm:px-8 sm:py-8">
        <div className="grid items-center gap-x-10 gap-y-6 lg:grid-cols-[1fr_1fr]">
          <div className="min-w-0">
            <div className="flex h-4"><Stars n={gold.length} size={18} /></div>
            <h1 className="display-title mt-2 text-4xl sm:text-6xl">{name}s Regal</h1>
            <p className="mt-3 text-muted">{positive} Achievements, {blunders} Blunders, {total} Badges gesamt</p>
            <div className="mt-6 flex min-h-[5rem] flex-wrap items-end gap-x-2 gap-y-2 border-b-[5px] border-chalk px-1">
              {gold.map((y) => <ChampionCup key={y} year={y} size={50} />)}
              {silver.map((y) => <PlaceMedal key={`s${y}`} place={2} year={y} />)}
              {bronze.map((y) => <PlaceMedal key={`b${y}`} place={3} year={y} />)}
              {gold.length + silver.length + bronze.length === 0 && <p className="pb-3 text-muted">Noch keine Medaille.</p>}
            </div>
          </div>
          <figure className="flex flex-col items-center">
            <StickerHelmet name={name} stickers={stickers} active={tab} />
            <figcaption className="mt-2 text-center text-sm text-muted">Ein Sticker für jedes Achievement, wie auf den Helmen im College.</figcaption>
          </figure>
        </div>
      </section>

      {groups.length === 0 ? <p className="text-muted">Noch keine Badges. Sie kommen mit dem ersten Spieltag.</p> : (
        <section>
          <Tabs tabs={groups.map((g) => ({ key: g.key, label: g.label, count: g.cards.length }))} value={tab} onChange={setTab} label="Badge-Gruppe" />
          <ul className="mt-4 grid gap-x-10 md:grid-cols-2">
            {group?.cards.map((c) => <Card key={c.key} card={c} blunder={tab === "blunders"} />)}
          </ul>
        </section>
      )}
    </div>
  );
}

function Card({ card, blunder }: { card: TrophyCard; blunder: boolean }) {
  const [open, setOpen] = useState(false);
  const n = card.times.length;
  const shown = open ? card.times : card.times.slice(-4);
  return (
    <li className="flex gap-4 border-t border-rule py-4">
      <span aria-hidden className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 ${blunder ? "border-bad text-bad" : "border-ink text-ink"}`}>
        <Icon name={card.icon} size={26} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-bold leading-tight">{card.title}</h2>
          <span className={`score shrink-0 text-2xl ${blunder ? "text-bad" : ""}`} aria-label={`${n}-mal`}>×{n}</span>
        </div>
        <p className="mt-1 text-sm text-muted">{card.description}</p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {shown.map((t, i) => (
            <li key={i} className="rounded-card bg-surface-3 px-2 py-1 text-xs tabular-nums">
              <span className="font-semibold">{when(t)}</span>{t.value && <span className="text-muted">: {t.value}</span>}
            </li>
          ))}
        </ul>
        {n > 4 && (
          <button type="button" className="more" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? "Weniger zeigen" : `Alle ${n} Termine zeigen`}
          </button>
        )}
      </div>
    </li>
  );
}
