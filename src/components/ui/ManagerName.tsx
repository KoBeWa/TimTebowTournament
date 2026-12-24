import Link from "next/link";
import Helmet from "@/components/manager/Helmet";

// Manager name with their helmet; links to the profile unless `plain`. `flip` mirrors the pair (right side of a matchup).
export default function ManagerName({ id, plain, className = "", size = 20, flip }: {
  id: string; plain?: boolean; className?: string; size?: number; flip?: boolean;
}) {
  const inner = <><Helmet id={id} size={size} flip={flip} /><span className="truncate">{id}</span></>;
  const cls = `inline-flex min-w-0 items-center gap-2 ${flip ? "flex-row-reverse" : ""} ${className}`;
  return plain
    ? <span className={cls}>{inner}</span>
    : <Link href={`/manager/${id}`} className={`${cls} underline-offset-4 hover:underline`}>{inner}</Link>;
}
