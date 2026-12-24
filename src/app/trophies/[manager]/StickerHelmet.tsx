import { MANAGER_COLORS } from "@/lib/constants";
import { Icon, type IconName } from "../icons";

export type StickerDef = { id: string; icon: IconName; group: string };

// Outline of the side of the shell where stickers may sit (same coordinates as the Helmet drawing, times ten)
const SHELL = "M35 310C35 140 156 30 315 30C475 30 580 135 585 275C586 302 571 318 545 320L433 329C407 331 394 348 398 373L415 485C421 525 400 550 360 550H274C244 550 228 540 210 517C186 486 148 478 102 470C60 462 35 390 35 310Z";
const POLY: [number, number][] = [[50, 300], [62, 190], [140, 85], [315, 42], [470, 80], [555, 180], [572, 285], [540, 308], [410, 318], [380, 360], [400, 500], [360, 535], [240, 535], [195, 485], [100, 455], [58, 385]];

function inside(x: number, y: number) {
  let hit = false;
  for (let i = 0, j = POLY.length - 1; i < POLY.length; j = i++) {
    const [xi, yi] = POLY[i], [xj, yj] = POLY[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

// Honeycomb of places on the shell; the stickers shrink until all of them fit
function places(n: number) {
  for (let r = 40; r > 8; r -= 0.5) {
    const out: [number, number][] = [];
    for (let row = 0, y = 45 + r; y < 540; row++, y += r * 1.82) {
      for (let x = 40 + r + (row % 2) * r * 1.05; x < 580; x += r * 2.1) {
        const k = r * 0.85;
        if (inside(x - k, y) && inside(x + k, y) && inside(x, y - k) && inside(x, y + k) && Math.hypot(x - 295, y - 395) > r + 34) out.push([x, y]);
      }
    }
    if (out.length >= n) {
      // fill from the back of the helmet downwards, like a real one
      return { r, spots: out.slice(0, n) };
    }
  }
  return { r: 8, spots: [] as [number, number][] };
}

// A big helmet with one sticker per achievement. `active` lifts the stickers of the open group.
export default function StickerHelmet({ name, stickers, active }: { name: string; stickers: StickerDef[]; active: string }) {
  const { r, spots } = places(stickers.length);
  const anyActive = stickers.some((s) => s.group === active);
  return (
    <svg viewBox="0 0 640 600" className="h-auto w-full max-w-[34rem]" role="img"
      aria-label={`Helm von ${name} mit ${stickers.length} Stickern, einer für jedes Abzeichen`}>
      <g fill="none" stroke="var(--color-chalk)" strokeWidth="30" strokeLinecap="round" strokeLinejoin="round">
        <path d="M410 375h185c16 0 24 10 22 26l-15 104c-3 19-14 29-32 29H460" />
        <path d="M430 455h176M525 375l-12 159" />
      </g>
      <path fill={MANAGER_COLORS[name]} stroke="var(--color-chalk)" strokeWidth="8" d={SHELL} />
      <circle cx="295" cy="395" r="30" fill="var(--color-turf-deep)" />
      {spots.map(([x, y], i) => {
        const s = stickers[i];
        const on = !anyActive || s.group === active;
        return (
          <g key={s.id} opacity={on ? 1 : 0.28} style={{ transition: "opacity 160ms" }}>
            <circle cx={x} cy={y} r={r} fill="var(--color-chalk)" stroke="var(--color-turf-deep)" strokeWidth="2.5" />
            <svg x={x - r * 0.68} y={y - r * 0.68} width={r * 1.36} height={r * 1.36} viewBox="0 0 24 24" className="text-turf-deep [--detail:var(--color-chalk)]">
              <Icon name={s.icon} size={24} />
            </svg>
          </g>
        );
      })}
    </svg>
  );
}
