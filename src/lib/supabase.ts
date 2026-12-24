import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// On the server a failed read throws instead of coming back as empty data: the page then keeps its last good version
// (ISR) rather than storing a half empty one for an hour. In the browser the components handle `error` themselves.
if (typeof window === "undefined") {
  const from = supabase.from.bind(supabase);
  supabase.from = ((table: string) => {
    const query = from(table);
    const select = query.select.bind(query);
    query.select = ((...args: Parameters<typeof select>) => select(...args).throwOnError()) as typeof query.select;
    return query;
  }) as typeof supabase.from;
  const rpc = supabase.rpc.bind(supabase);
  supabase.rpc = ((...args: Parameters<typeof rpc>) => rpc(...args).throwOnError()) as typeof supabase.rpc;
}
