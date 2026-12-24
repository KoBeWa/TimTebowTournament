import type { Metadata } from "next";
import Link from "next/link";
import { CURRENT_SEASON, MOCK_DRAFT_OPEN } from "@/lib/constants";
import PageHeader from "@/components/ui/PageHeader";
import MockDraftPage from "./MockDraftPage";

export const metadata: Metadata = { title: "Mock Draft" };

// While the game is open, saved mocks must show at once: add
// `export const dynamic = "force-dynamic";` here when setting MOCK_DRAFT_OPEN to true.

// The empty draft board: the first round is still to be called
const PICKS = Array.from({ length: 32 }, (_, i) => i + 1);

export default function MockDraft() {
  if (MOCK_DRAFT_OPEN) return <MockDraftPage />;

  return (
    <div>
      <PageHeader title="Mock Draft" description="Das Tippspiel zum NFL Draft." />
      <section className="turf overflow-hidden rounded-[var(--radius-card)]">
        <div className="px-4 py-6 sm:px-8 sm:py-8">
          <h2 className="display-title text-2xl sm:text-4xl">Die Tafel ist leer bis April</h2>
          <p className="mt-3 max-w-[56ch] text-base text-muted">
            Vor dem nächsten NFL Draft Ende April geht es mit neuen Prospects wieder los. Bis dahin gibt es hier nichts zu tippen.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link href="/drafts" className="btn-primary">Zu unseren Drafts</Link>
            <Link href={`/drafts/${CURRENT_SEASON}`} className="btn">Draft {CURRENT_SEASON} ansehen</Link>
          </div>
        </div>
        <ol aria-hidden className="grid grid-cols-8 gap-px border-t border-rule bg-rule">
          {PICKS.map((n) => (
            <li key={n} className="score flex aspect-square items-start bg-turf p-1.5 text-sm text-muted sm:aspect-[3/2] sm:p-2 sm:text-xl">{n}</li>
          ))}
        </ol>
      </section>
    </div>
  );
}
