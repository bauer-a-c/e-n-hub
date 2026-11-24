import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

// Read through the signed-in browser client so existing row policies remain authoritative.
async function allPages<T>(read: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 500) {
    const response = await read(from, from + 499);
    if (response.error) throw new Error(response.error.message);
    const page = response.data ?? [];
    rows.push(...page);
    if (page.length < 500) return rows;
  }
}

export const hubSearchQuery = (userId: string) => queryOptions({
  queryKey: ["hub-search", userId],
  queryFn: async () => {
    const [companies, visits, events, projects, items, issues] = await Promise.all([
      allPages((from, to) => supabase.from("companies").select("*").is("archived_at", null).order("id").range(from, to)),
      allPages((from, to) => supabase.from("visits").select("*").is("archived_at", null).order("id").range(from, to)),
      allPages((from, to) => supabase.from("events").select("*, attendance(*)").is("archived_at", null).order("id").range(from, to)),
      allPages((from, to) => supabase.from("projects").select("*").is("archived_at", null).order("id").range(from, to)),
      allPages((from, to) => supabase.from("newsletter_items").select("*").is("archived_at", null).order("id").range(from, to)),
      allPages((from, to) => supabase.from("newsletter_issues").select("*").is("archived_at", null).order("id").range(from, to)),
    ]);
    return { companies, visits, events, projects, items, issues };
  },
});