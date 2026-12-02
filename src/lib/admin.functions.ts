import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Role = "lead_admin" | "project_lead" | "partner_admin" | "newsletter_admin" | "partner_user";

async function assertLead(ctx: { supabase: any; userId: string }) {
  const { data } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "lead_admin" });
  if (!data) throw new Error("Nur Super-Admins dürfen das.");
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

export const deleteHubUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: { user_id: string; confirmation: string }) => {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(i.user_id) || i.confirmation !== "LÖSCHEN") {
      throw new Error("Bitte die Löschung mit LÖSCHEN bestätigen.");
    }
    return i;
  })
  .handler(async ({ data, context }) => {
    await assertLead(context);
    if (data.user_id === context.userId) throw new Error("Das eigene Benutzerkonto kann nicht gelöscht werden.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Hard deletion cascades to profile, roles and sessions; activity audit snapshots stay intact.
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.user_id, false);
    if (error) throw new Error("Das Benutzerkonto konnte nicht gelöscht werden. Bitte erneut versuchen.");
    return { ok: true };
  });
