import Link from "next/link";
import { MANAGER_COLORS, MANAGER_INK } from "@/lib/constants";
import type { FinalGame } from "@/lib/season";
import { fmtNum } from "@/lib/format";
import Helmet from "./Helmet";

const BANNER = "relative flex w-[7.25rem] shrink-0 snap-start flex-col items-center px-2 pb-9 pt-4 text-center [clip-path:polygon(0_0,100%_0,100%_100%,50%_calc(100%-1.5rem),0_100%)] sm:w-auto";

// Championship banners under the roof: one per title, the running season still blank
export default function Rafters({ finals, open }: { finals: FinalGame[]; open?: { year: number; note: string } }) {
  return (
    <div className="no-scrollbar -mx-4 snap-x scroll-px-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div className="flex min-w-max gap-2 border-t-[6px] border-ink sm:grid sm:min-w-0 sm:grid-cols-6 xl:grid-cols-12">
        {[...(open ? [{ open }] : []), ...[...finals].reverse()].map((f) => ("open" in f ? (
          <div key="open" className={`${BANNER} bg-paper-3 text-ink`}>
            <span className="score text-2xl">{f.open.year}</span>
            <span className="score mt-3 text-4xl text-faint">?</span>
            <span className="mt-auto pt-3 text-xs">{f.open.note}</span>
          </div>
        ) : (
          <Link key={f.year} href={`/history/${f.year}`} className={`${BANNER} focus-visible:outline-offset-[-6px]`}
            style={{ background: MANAGER_COLORS[f.winner], color: MANAGER_INK[f.winner], outlineColor: MANAGER_INK[f.winner] }}>
            <span className="score text-2xl">{f.year}</span>
            <Helmet id={f.winner} mono size={44} className="mt-3" />
            <span className="mt-2 font-bold">{f.winner}</span>
            <span className="text-xs tabular-nums">{fmtNum(f.winScore)} zu {fmtNum(f.loseScore)}</span>
            <span className="text-xs">gegen {f.loser}</span>
          </Link>
        )))}
      </div>
    </div>
  );
}
