import Link from "next/link";
import Helmet from "@/components/manager/Helmet";

// On touch screens the link answers in a 44 px high band around the name, without making rows taller
const TOUCH = "pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:top-1/2 pointer-coarse:after:h-11 pointer-coarse:after:-translate-y-1/2";

// Manager name with their helmet; links to the profile unless `plain`. `flip` mirrors the pair (right side of a matchup).
export default function ManagerName({ id, plain, className = "", size = 20, flip }: {
  id: string; plain?: boolean; className?: string; size?: number; flip?: boolean;
}) {
  const inner = <><Helmet id={id} size={size} flip={flip} /><span className="truncate">{id}</span></>;
  const cls = `inline-flex min-w-0 items-center align-middle gap-2 ${flip ? "flex-row-reverse" : ""} ${className}`;
  return plain
    ? <span className={cls}>{inner}</span>
    : <Link href={`/manager/${id}`} className={`${cls} underline-offset-4 hover:underline ${TOUCH}`}>{inner}</Link>;
}
