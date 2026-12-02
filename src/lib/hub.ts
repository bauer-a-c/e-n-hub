import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { alphabetical } from "@/lib/sorting";

export type Role = "lead_admin" | "project_lead" | "partner_admin" | "newsletter_admin" | "partner_user";
export const ROLE_LABEL: Record<Role, string> = { lead_admin: "Super-Admin", project_lead: "Projektleitung", partner_admin: "Partner-Admin", newsletter_admin: "Newsletter-Admin", partner_user: "Nutzer" };

export const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return null;
    const [{ data: profile }, { data: roles }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", u.user.id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", u.user.id),
    ]);
    const roleList = (roles ?? []).map((r) => r.role as Role);
    const role = highestRole(roleList);
    return { user: u.user, profile, role, roles: roleList };
  },
});
export function useMe() { return useQuery(meQuery); }

export type Me = NonNullable<Awaited<ReturnType<NonNullable<typeof meQuery.queryFn>>>>;

export function canEdit(me: { role: Role; user: { id: string }; profile: { org_id: string | null } | null } | null | undefined, row: { created_by: string | null; created_by_org: string | null }) {
  if (!me) return false;
  if (me.role === "lead_admin") return true;
  if (me.role === "project_lead") return true;
  if (row.created_by === me.user.id) return true;
  return me.role === "partner_admin" && row.created_by_org === me.profile?.org_id;
}
export function isAdmin(role?: Role) { return role === "lead_admin" || role === "project_lead" || role === "partner_admin"; }
/** Permissions always follow the highest assigned role. */
export const ROLE_RANK: Role[] = ["lead_admin", "project_lead", "partner_admin", "newsletter_admin", "partner_user"];
export function highestRole(roles: Role[]): Role { return ROLE_RANK.find((r) => roles.includes(r)) ?? "partner_user"; }

export function useOptions(key: string) {
  const q = useQuery({ queryKey: ["options"], queryFn: async () => (await supabase.from("option_lists").select("*").order("sort")).data ?? [], staleTime: 60_000 });
  return alphabetical((q.data ?? []).filter((o) => o.list_key === key && o.active).map((o) => o.value), (value) => value);
}
export function useOrgs() {
  return alphabetical(useQuery({ queryKey: ["orgs"], queryFn: async () => (await supabase.from("organizations").select("*").order("sort")).data ?? [], staleTime: 300_000 }).data ?? [], (org) => org.name);
}
export function useCompanies() {
  return useQuery({ queryKey: ["companies"], queryFn: async () => alphabetical((await supabase.from("companies").select("*").is("archived_at", null).order("name")).data ?? [], (company) => company.name) });
}
export function useSetting<T = any>(key: string) {
  return useQuery({ queryKey: ["setting", key], queryFn: async () => ((await supabase.from("app_settings").select("value").eq("key", key).maybeSingle()).data?.value ?? {}) as T });
}

export const fmtDate = (d?: string | null) => (d ? new Date(d).toLocaleDateString("de-DE") : "");
export const lastChange = (r?: { updated_at?: string | null; updated_by_initials?: string | null } | null) => (r?.updated_at ? `${fmtDate(r.updated_at)}${r.updated_by_initials ? ` · ${r.updated_by_initials}` : ""}` : "–");
export const fmtDateTime = (d?: string | null) => (d ? new Date(d).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" }) : "");
