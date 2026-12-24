"use client";

import { useEffect, useState } from "react";
import Tabs from "@/components/ui/Tabs";

const TABS = [
  { key: "aufstellungen", label: "Aufstellungen" },
  { key: "verlauf", label: "Spielverlauf" },
  { key: "vergleich", label: "Vergleich" },
] as const;
type Key = (typeof TABS)[number]["key"];

// The chosen view is kept in the address (#verlauf), so it can be shared and survives going back
export default function MatchupTabs({ lineups, verlauf, vergleich }: { lineups: React.ReactNode; verlauf: React.ReactNode; vergleich: React.ReactNode }) {
  const [tab, setTab] = useState<Key>("aufstellungen");
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (TABS.some((t) => t.key === hash)) queueMicrotask(() => setTab(hash as Key));
  }, []);
  const choose = (key: Key) => {
    setTab(key);
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}#${key}`);
  };
  return (
    <div>
      <div className="mb-8"><Tabs tabs={TABS} value={tab} onChange={choose} label="Ansicht" /></div>
      <div role="tabpanel">{tab === "aufstellungen" ? lineups : tab === "verlauf" ? verlauf : vergleich}</div>
    </div>
  );
}
