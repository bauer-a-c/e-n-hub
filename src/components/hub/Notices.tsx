import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { fmtDateTime } from "@/lib/hub";

export function Notices({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data = [] } = useQuery({ queryKey: ["notices", userId], queryFn: async () =>
    (await supabase.from("notices").select("*").eq("to_user", userId).order("created_at", { ascending: false }).limit(20)).data ?? [], refetchInterval: 30_000 });
  useEffect(() => {
    const refresh = () => { void qc.invalidateQueries({ queryKey: ["notices", userId] }); };
    const channel = supabase
      .channel(`notices-${userId}-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "notices", filter: `to_user=eq.${userId}` }, refresh)
      .subscribe((status) => { if (status === "SUBSCRIBED") refresh(); });
    return () => { void supabase.removeChannel(channel); };
  }, [qc, userId]);
  const unread = data.filter((n) => !n.read_at).length;
  return (
    <Popover onOpenChange={async (o) => { if (o && unread) { await supabase.from("notices").update({ read_at: new Date().toISOString() }).eq("to_user", userId).is("read_at", null); qc.invalidateQueries({ queryKey: ["notices"] }); } }}>
      <PopoverTrigger className="relative flex items-center gap-2 text-sm text-muted-foreground">
        <Bell className="h-4 w-4" />Hinweise
        {unread > 0 && <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{unread}</span>}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        {data.length === 0 ? <p className="text-sm text-muted-foreground">Keine Hinweise.</p> :
          <ul className="space-y-3">{data.map((n) => <li key={n.id} className="text-sm"><div className="text-xs text-muted-foreground">{fmtDateTime(n.created_at)}</div>{n.message}</li>)}</ul>}
      </PopoverContent>
    </Popover>
  );
}
