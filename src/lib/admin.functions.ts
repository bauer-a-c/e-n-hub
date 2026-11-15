import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Role = "lead_admin" | "partner_admin" | "partner_user";

async function assertLead(ctx: { supabase: any; userId: string }) {
  const { data } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "lead_admin" });
  if (!data) throw new Error("Nur der Projektlead darf das.");
}

export const createHubUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: { email: string; password: string; full_name: string; initials: string; org_id: string; role: Role }) => {
    if (!i.email || !i.password || i.password.length < 8 || !i.initials || !i.org_id) throw new Error("Bitte alle Felder ausfüllen (Passwort mind. 8 Zeichen).");
    return i;
  })
  .handler(async ({ data, context }) => {
    await assertLead(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email, password: data.password, email_confirm: true, user_metadata: { full_name: data.full_name },
    });
    if (error) throw new Error(error.message);
    const id = created.user.id;
    const { error: pe } = await supabaseAdmin.from("profiles").update({ initials: data.initials.toUpperCase(), org_id: data.org_id, active: true, full_name: data.full_name }).eq("id", id);
    if (pe) throw new Error(pe.message);
    await supabaseAdmin.from("user_roles").delete().eq("user_id", id);
    await supabaseAdmin.from("user_roles").insert({ user_id: id, role: data.role });
    return { id };
  });

export const setHubUserRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: { user_id: string; role: Role }) => i)
  .handler(async ({ data, context }) => {
    await assertLead(context);
    if (data.user_id === context.userId && data.role !== "lead_admin") throw new Error("Eigene Lead-Rolle kann nicht entzogen werden.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("user_roles").delete().eq("user_id", data.user_id);
    const { error } = await supabaseAdmin.from("user_roles").insert({ user_id: data.user_id, role: data.role });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
