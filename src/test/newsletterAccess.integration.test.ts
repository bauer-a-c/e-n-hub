import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
const url = process.env["NEWSLETTER_TEST_URL"], key = process.env["NEWSLETTER_TEST_KEY"], partnerToken = process.env["NEWSLETTER_PARTNER_TOKEN"], leadToken = process.env["NEWSLETTER_LEAD_TOKEN"];
const configured = Boolean(url && key && partnerToken && leadToken);
const client = (token?: string) => {
  if (!url || !key) throw new Error("Missing test configuration");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, ...(token ? { global: { headers: { Authorization: `Bearer ${token}` } } } : {}) });
};
describe.skipIf(!configured)("Newsletter live permissions", () => {
  it("partners create assigned entries and edit their own, only leads create empty issues", async () => {
    const partner = client(partnerToken), lead = client(leadToken);
    const anonymous = await client().from("newsletter_items").select("id"); expect(anonymous.data ?? []).toEqual([]);
    const denied = await partner.rpc("create_named_newsletter_issue", { _name: "Unberechtigte Ausgabe" }); expect(denied.error).not.toBeNull();
    const issue = await lead.rpc("create_named_newsletter_issue", { _name: "Newsletter Rechteprüfung – bitte entfernen" }); expect(issue.error).toBeNull();
    const entries = await partner.from("newsletter_items").select("id").eq("issue_id", issue.data); expect(entries.data).toEqual([]);
    const fields = { title: "Newsletter Rechteprüfung – bitte entfernen", category: "Information", start_date: "2026-12-01", end_date: "2026-12-03", target_url: "https://example.org", graphic_status: "NEIN" };
    const unassigned = await partner.from("newsletter_items").insert(fields); expect(unassigned.error).not.toBeNull();
    const missingLink = await partner.from("newsletter_items").insert({ ...fields, issue_id: issue.data, target_url: "" }); expect(missingLink.error).not.toBeNull();
    const missingGraphic = await partner.from("newsletter_items").insert({ ...fields, issue_id: issue.data, graphic_status: "JA" }); expect(missingGraphic.error).not.toBeNull();
    const created = await partner.from("newsletter_items").insert({ ...fields, issue_id: issue.data }).select("*").single();
    expect(created.error).toBeNull(); if (!created.data) throw new Error("No created item");
    const id = created.data["id"] as string;
    expect(created.data["issue_id"]).toBe(issue.data);
    const updated = await partner.from("newsletter_items").update({ comments: "Eigene Bearbeitung" }).eq("id", id).select("comments").single(); expect(updated.data?.["comments"]).toBe("Eigene Bearbeitung");
    const moved = await partner.from("newsletter_items").update({ issue_id: null }).eq("id", id); expect(moved.error).not.toBeNull();
  });
});
