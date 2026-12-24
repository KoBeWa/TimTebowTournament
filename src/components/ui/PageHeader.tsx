import Link from "next/link";

// One header for every page: optional way back, title, one line of context, actions on the right
export default function PageHeader({ title, description, crumbs, children }: {
  title: React.ReactNode;
  description?: React.ReactNode;
  crumbs?: { label: string; href: string }[];
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-7 sm:mb-9">
      {crumbs && crumbs.length > 0 && (
        <nav aria-label="Pfad" className="-mt-2 mb-1 flex items-center gap-2 text-sm">
          {crumbs.map((c) => <Link key={c.href} href={c.href} className="more">Zurück zu {c.label}</Link>)}
        </nav>
      )}
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="min-w-0">
          <h1 className="display-title text-3xl text-ink sm:text-4xl lg:text-5xl">{title}</h1>
          {description && <p className="mt-3 max-w-[60ch] text-base text-muted">{description}</p>}
        </div>
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      </div>
    </header>
  );
}
