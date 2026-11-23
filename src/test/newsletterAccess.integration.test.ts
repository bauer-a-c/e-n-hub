import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
const url = process.env["NEWSLETTER_TEST_URL"], key = process.env["NEWSLETTER_TEST_KEY"], partnerToken = process.env["NEWSLETTER_PARTNER_TOKEN"], leadToken = process.env["NEWSLETTER_LEAD_TOKEN"];
const configured = Boolean(url && key && partnerToken && leadToken);
const client = (token?: string) => {
  if (!url || !key) throw new Error("Missing test configuration");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, ...(token ? { global: { headers: { Authorization: `Bearer ${token}` } } } : {}) });
};
describe.skipIf(!configured)("Newsletter live permissions", () => {
  it("all active partners create entries, only lead admins assign open entries, and issued entries remain protected", async () => {
    const partner = client(partnerToken), lead = client(leadToken);
    const anonymous = await client().from("newsletter_items").select("id"); expect(anonymous.data ?? []).toEqual([]);
    const created = await partner.from("newsletter_items").insert({ title: "Newsletter Rechteprüfung – bitte entfernen", category: "Information", teaser_text: "Integrationstest" }).select("*").single();
    expect(created.error).toBeNull(); if (!created.data) throw new Error("No created item");
    expect(created.data["created_by_initials"]).toBe("TST");
    const id = created.data["id"] as string;
    const updated = await partner.from("newsletter_items").update({ comments: "Eigene Bearbeitung" }).eq("id", id).select("comments").single(); expect(updated.data?.["comments"]).toBe("Eigene Bearbeitung");
    const denied = await partner.rpc("create_newsletter_issue", { _item_ids: [id], _from: "2026-12-01", _to: "2026-12-31" }); expect(denied.error).not.toBeNull();
    const issue = await lead.rpc("create_newsletter_issue", { _item_ids: [id], _from: "2026-12-01", _to: "2026-12-31" }); expect(issue.error).toBeNull();
    const readback = await partner.from("newsletter_items").select("issue_id").eq("id", id).single(); expect(readback.data?.["issue_id"]).toBe(issue.data);
    const again = await lead.rpc("create_newsletter_issue", { _item_ids: [id], _from: "2026-12-01", _to: "2026-12-31" }); expect(again.error).not.toBeNull();
    const protectedWrite = await partner.from("newsletter_items").update({ title: "Changed" }).eq("id", id).select("id"); expect(protectedWrite.data ?? []).toEqual([]);
    const saved = await lead.from("newsletter_issues").select("snapshot").eq("id", issue.data).single(); expect(saved.data?.["snapshot"]).toMatchObject([{ title: "Newsletter Rechteprüfung – bitte entfernen", comments: "Eigene Bearbeitung" }]);
  });
});