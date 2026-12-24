"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CalendarDays, House, Shirt, Trophy, Users } from "lucide-react";
import { NAV_GROUPS, CURRENT_SEASON, type NavGroup, type NavLink } from "@/lib/constants";
import Helmet from "@/components/manager/Helmet";
import SearchPalette from "@/components/search/SearchPalette";
import ThemeToggle from "./ThemeToggle";

const GROUP_ICONS = { calendar: CalendarDays, trophy: Trophy, users: Users, shirt: Shirt } as const;
const isManager = (l: NavLink) => l.href.startsWith("/manager/");

// The season table lives under /history but belongs to "Saison"
function linkActive(l: NavLink, pathname: string) {
  const season = `/history/${CURRENT_SEASON}`;
  if (l.href === "/history") return pathname.startsWith("/history") && !pathname.startsWith(season);
  const hit = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  // A deeper destination of its own (/playoffs/live) wins over its parent (/playoffs)
  const deeper = NAV_GROUPS.some((g) => g.links.some((o) => o.href.startsWith(`${l.href}/`) && hit(o.href)));
  return hit(l.href) && !deeper;
}
const groupActive = (g: NavGroup, pathname: string) => g.links.some((l) => linkActive(l, pathname));

function Brand() {
  return (
    <Link href="/" aria-label="Tim Tebow Tournament, zur Startseite" className="flex min-h-11 items-center gap-2.5">
      <span aria-hidden className="score flex h-9 items-center bg-accent px-1.5 text-xl text-accent-ink">TTT</span>
      <span className="display-title text-base text-chalk max-[359px]:hidden lg:text-lg">Tim Tebow Tournament</span>
    </Link>
  );
}

// One destination of the current section
function SubLink({ link, active }: { link: NavLink; active: boolean }) {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const el = ref.current, strip = el?.parentElement;
    if (active && el && strip) strip.scrollLeft = el.offsetLeft - (strip.clientWidth - el.offsetWidth) / 2;
  }, [active]);
  return (
    <Link ref={ref} href={link.href} aria-current={active ? "page" : undefined}
      className={`flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap px-3 text-sm transition-colors focus-visible:outline-offset-[-3px] ${
        active ? "font-bold text-ink shadow-[inset_0_-4px_0_var(--color-accent)]" : "font-medium text-muted hover:text-ink"}`}>
      {isManager(link) && <Helmet id={link.label} size={20} />}
      {link.label}
    </Link>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  // The open sheet belongs to the page it was opened on, so any navigation closes it
  const [sheet, setSheet] = useState<{ group: string; at: string } | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const open = sheet?.at === pathname ? NAV_GROUPS.find((g) => g.label === sheet.group) : undefined;
  const current = NAV_GROUPS.find((g) => groupActive(g, pathname));

  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (!sheetRef.current?.contains(e.target as Node)) setSheet(null); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setSheet(null); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, []);

  return (
    <>
      <a href="#inhalt" className="btn-primary fixed left-4 top-3 z-[60] -translate-y-20 focus:translate-y-0">Zum Inhalt</a>

      <header className="turf sticky top-0 z-40">
        <div className="mx-auto flex h-14 max-w-[84rem] items-center gap-3 px-4 sm:px-6 lg:h-16 lg:px-10">
          <Brand />
          <nav aria-label="Hauptnavigation" className="ml-6 hidden h-full items-stretch lg:flex">
            {NAV_GROUPS.map((g) => {
              const active = g === current;
              return (
                <Link key={g.label} href={g.links[0].href} aria-current={active ? "true" : undefined}
                  className={`flex items-center px-4 text-base transition-colors focus-visible:outline-offset-[-4px] ${
                    active ? "bg-chalk font-bold text-turf" : "font-semibold text-chalk hover:bg-turf-2"}`}>
                  {g.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <SearchPalette />
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* The pages of the current section, one tap away on every screen */}
      {current && (
        <nav aria-label={current.label} className="border-b border-rule bg-paper-2">
          <div className="no-scrollbar mx-auto flex max-w-[84rem] overflow-x-auto px-1 sm:px-3 lg:px-7">
            {current.links.map((l) => <SubLink key={l.href} link={l} active={linkActive(l, pathname)} />)}
          </div>
        </nav>
      )}

      {/* Below lg: the sections within reach of the thumb */}
      <div ref={sheetRef} className="lg:hidden">
        {open && (
          <div className="fixed inset-x-0 z-50 max-h-[70dvh] overflow-y-auto border-t-4 border-accent bg-paper-2 px-4 pb-4 pt-3 shadow-[0_-12px_32px_rgb(2_5_29/0.35)]"
            style={{ bottom: "calc(4rem + env(safe-area-inset-bottom))" }}>
            <ul className="grid grid-cols-1">
              {open.links.filter((l) => !isManager(l)).map((l) => (
                <li key={l.href} className="border-b border-rule last:border-0">
                  <Link href={l.href} aria-current={linkActive(l, pathname) ? "page" : undefined} className="flex min-h-14 flex-col justify-center py-2">
                    <span className={`text-base font-bold ${linkActive(l, pathname) ? "text-signal" : "text-ink"}`}>{l.label}</span>
                    {l.desc && <span className="text-sm text-muted">{l.desc}</span>}
                  </Link>
                </li>
              ))}
            </ul>
            {open.links.some(isManager) && (
              <div className="mt-3 grid grid-cols-4 gap-1">
                {open.links.filter(isManager).map((l) => (
                  <Link key={l.href} href={l.href} aria-current={linkActive(l, pathname) ? "page" : undefined}
                    className={`flex flex-col items-center gap-1.5 rounded-[var(--radius-card)] py-3 text-sm ${linkActive(l, pathname) ? "bg-paper-3 font-bold" : "font-medium"}`}>
                    <Helmet id={l.label} size={36} />{l.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
        <nav aria-label="Bereiche" className="turf fixed inset-x-0 bottom-0 z-50 flex items-stretch"
          style={{ height: "calc(4rem + env(safe-area-inset-bottom))", paddingBottom: "env(safe-area-inset-bottom)" }}>
          <Link href="/" aria-current={pathname === "/" ? "page" : undefined}
            className={`flex flex-1 flex-col items-center justify-center gap-1 text-xs focus-visible:outline-offset-[-4px] ${
              pathname === "/" && !open ? "bg-chalk font-bold text-turf" : "font-medium text-chalk"}`}>
            <House size={20} aria-hidden />Start
          </Link>
          {NAV_GROUPS.map((g) => {
            const Icon = GROUP_ICONS[g.icon];
            const active = open ? open === g : g === current;
            return (
              <button key={g.label} type="button" aria-expanded={open === g} aria-haspopup="true"
                onClick={() => setSheet(open === g ? null : { group: g.label, at: pathname })}
                className={`flex flex-1 flex-col items-center justify-center gap-1 text-xs focus-visible:outline-offset-[-4px] ${
                  active ? "bg-chalk font-bold text-turf" : "font-medium text-chalk"}`}>
                <Icon size={20} aria-hidden />{g.label}
              </button>
            );
          })}
        </nav>
      </div>
    </>
  );
}
