import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

const url = process.env["NEWSLETTER_TEST_URL"], key = process.env["NEWSLETTER_TEST_KEY"], leadToken = process.env["NEWSLETTER_LEAD_TOKEN"], partnerToken = process.env["NEWSLETTER_PARTNER_TOKEN"];
const configured = Boolean(url && key && leadToken && partnerToken);
function client(token?: string) {
  if (!url || !key) throw new Error("Missing test configuration");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, ...(token ? { global: { headers: { Authorization: `Bearer ${token}` } } } : {}) });
}
describe.skipIf(!configured)("Newsletter issue editing permissions", () => {
  it("allows leads to change title and deadline without reopening a closed issue", async () => {
    const lead = client(leadToken);
    const created = await lead.rpc("create_deadlined_newsletter_issue", { _name: "Newsletter Bearbeitungsprüfung – bitte entfernen", _deadline: "2026-12-01" });
    expect(created.error).toBeNull();
    if (!created.data) throw new Error("Missing issue");
    const id = created.data as string;
    expect((await lead.rpc("close_newsletter_issue", { _issue_id: id })).error).toBeNull();
    const before = await lead.from("newsletter_issues").select("closed_at,sort_order").eq("id", id).single();
    const fields = { _issue_id: id, _name: "Newsletter aktualisiert – bitte entfernen", _deadline: "2027-01-15" };
    expect((await client(partnerToken).rpc("update_newsletter_issue", fields)).error).not.toBeNull();
    expect((await client().rpc("update_newsletter_issue", fields)).error).not.toBeNull();
    expect((await lead.rpc("update_newsletter_issue", { ...fields, _name: " " })).error).not.toBeNull();
    expect((await lead.rpc("update_newsletter_issue", { ...fields, _deadline: null })).error).not.toBeNull();
    expect((await lead.rpc("update_newsletter_issue", fields)).error).toBeNull();
    const after = await lead.from("newsletter_issues").select("name,deadline,closed_at,sort_order").eq("id", id).single();
    expect(after.data?.["name"]).toBe("Newsletter aktualisiert – bitte entfernen");
    expect(after.data?.["deadline"]).toBe("2027-01-15");
    expect(after.data?.["closed_at"]).toBeTruthy();
    expect(after.data?.["closed_at"]).toBe(before.data?.["closed_at"]);
    expect(after.data?.["sort_order"]).toBe(before.data?.["sort_order"]);
  });
});