import type { Metadata } from "next";
import { supabase } from "@/lib/supabase";
import PageHeader from "@/components/ui/PageHeader";
import RecordsExplorer, { type RecordRow } from "./RecordsExplorer";
import { RECORD_CATEGORY } from "./categories";
import { recordLabel } from "./labels";
import { fmtVal } from "./recordUtils";

export const metadata: Metadata = { title: "Rekorde" };

// Filters and search live in the address and are read in the browser, so this page can be static
export default async function RecordsPage() {
  // One current holder per record, well below the 1000 rows a request returns
  const { data, error } = await supabase
    .from("record_timeline")
    .select("record_key, record_label, manager_id, record_value, from_year")
    .eq("is_current", true)
    .order("record_key");
  if (error) throw new Error(error.message);

  const rows: RecordRow[] = (data ?? [])
    .map((r) => ({
      key: r.record_key as string,
      label: recordLabel(r.record_key, r.record_label),
      original: r.record_label as string,
      category: RECORD_CATEGORY[r.record_key] ?? "Milestones",
      holder: r.manager_id as string,
      value: fmtVal(Number(r.record_value)),
      since: r.from_year as number,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, "de"));

  return (
    <div>
      <PageHeader
        title="Rekorde"
        crumbs={[{ label: "Trophy Room", href: "/trophies" }]}
        description={`${rows.length} Bestmarken aus der Ligageschichte, die guten wie die peinlichen. Wer hält welche?`}
      />
      <RecordsExplorer rows={rows} />
    </div>
  );
}
