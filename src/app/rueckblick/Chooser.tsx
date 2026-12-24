import Link from "next/link";
import { CURRENT_SEASON, MANAGERS, MANAGER_COLORS, MANAGER_INK } from "@/lib/constants";
import Helmet from "@/components/manager/Helmet";

// The door to the story: eight big helmets
export default function Chooser() {
  return (
    <div>
      <h1 className="display-title text-5xl sm:text-6xl lg:text-[7rem]">Deine Saison {CURRENT_SEASON}</h1>
      <p className="mt-4 max-w-[52ch] text-lg text-muted">Neun Karten über dein Jahr: die großen Wochen, die bitteren, deine Helden und dein Glück. Wer bist du?</p>
      <ul className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {MANAGERS.map((id) => (
          <li key={id}>
            <Link href={`/rueckblick?m=${id}`} scroll={false}
              className="flex aspect-square flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] transition-transform hover:-translate-y-1 motion-reduce:hover:translate-y-0"
              style={{ background: MANAGER_COLORS[id], color: MANAGER_INK[id] }}>
              <Helmet id={id} mono size={160} className="h-auto w-[62%]" />
              <span className="display-title text-2xl sm:text-3xl">{id}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
