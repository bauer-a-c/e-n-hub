import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { orderedNewsletterItems } from "@/lib/newsletter";

export const newsletterQuery = queryOptions({
  queryKey: ["newsletter"],
  queryFn: async () => {
    const [items, issues, people] = await Promise.all([
      supabase.from("newsletter_items").select("*").is("archived_at", null),
      supabase.from("newsletter_issues").select("*").is("archived_at", null).order("sort_order"),
      supabase.from("profiles").select("id, initials, full_name"),
    ]);
    if (items.error) throw items.error; if (issues.error) throw issues.error; if (people.error) throw people.error;
    return { items: orderedNewsletterItems(items.data), issues: issues.data, people: people.data };
  },
  refetchInterval: 30_000,
});