import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { DashboardAvailability } from "@/lib/dashboardBlocks";

export const DASHBOARD_BLOCKS_QUERY_KEY = ["setting", "dashboard_blocks"] as const;

export function useDashboardBlocks() {
  return useQuery({
    queryKey: DASHBOARD_BLOCKS_QUERY_KEY,
    queryFn: async () => {
      const { data, error } = await supabase.from("app_settings").select("value").eq("key", "dashboard_blocks").maybeSingle();
      if (error) throw error;
      return (data?.value ?? {}) as DashboardAvailability;
    },
    refetchInterval: 10_000,
  });
}