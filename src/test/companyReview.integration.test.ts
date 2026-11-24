import { createClient } from "@supabase/supabase-js";
import { writeFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";

const url = process.env["COMPANY_TEST_URL"], key = process.env["COMPANY_TEST_KEY"];
const leadToken = process.env["COMPANY_LEAD_TOKEN"], partnerToken = process.env["COMPANY_PARTNER_TOKEN"];
const configured = Boolean(url && key && leadToken && partnerToken);
function client(token?: string) {
  if (!url || !key) throw new Error("Missing test configuration");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, ...(token ? { global: { headers: { Authorization: `Bearer ${token}` } } } : {}) });
}
const ids = { deleted: crypto.randomUUID(), merged: crypto.randomUUID(), target: crypto.randomUUID(), approved: crypto.randomUUID(), archived: crypto.randomUUID(), invalid: crypto.randomUUID(), deleteEvent: crypto.randomUUID(), mergeEvent: crypto.randomUUID(), deleteVisit: crypto.randomUUID(), mergeVisit: crypto.randomUUID(), deleteProject: crypto.randomUUID(), mergeProject: crypto.randomUUID() };

describe.skipIf(!configured)("Company rejection and merging access and persistence", () => {
  beforeAll(async () => {
    const artifacts = process.env["COMPANY_TEST_ARTIFACTS"];
    if (!artifacts) throw new Error("Missing fixture cleanup path");
    writeFileSync(artifacts, JSON.stringify(ids));
    const lead = client(leadToken);
    expect((await lead.from("companies").insert([ids.deleted, ids.merged, ids.target, ids.approved, ids.archived, ids.invalid].map((id) => ({ id, name: `ZZ Unternehmensprüfung ${id}`, city: "74072", place: "Heilbronn", industry: "28", size: "KMU", org_type: "Unternehmen" })))).error).toBeNull();
    expect((await lead.from("companies").update({ status: "geprüft" }).eq("id", ids.approved)).error).toBeNull();
    expect((await lead.from("companies").update({ archived_at: new Date().toISOString() }).eq("id", ids.archived)).error).toBeNull();
    for (const [source, event, visit, project] of [[ids.deleted, ids.deleteEvent, ids.deleteVisit, ids.deleteProject], [ids.merged, ids.mergeEvent, ids.mergeVisit, ids.mergeProject]]) {
      expect((await lead.from("events").insert({ id: event, kind: "workshop", title: "ZZ Gemeinsamer Workshop – Unternehmensprüfung", date_from: "2026-11-01", organizer_company_id: source, organizer_company_ids: [source, ids.target], cooperation_company_ids: [source, ids.target] })).error).toBeNull();
      expect((await lead.from("visits").insert({ id: visit, company_id: source, visit_date: "2026-11-02", intent: "Test", topics: ["Test"] })).error).toBeNull();
      expect((await lead.from("attendance").insert([{ event_id: event, company_id: source, registered: 3, attended: 2 }, { event_id: event, company_id: ids.target, registered: 5, attended: 4 }])).error).toBeNull();
      expect((await lead.from("projects").insert({ id: project, title: "ZZ Gemeinsames Projekt – Unternehmensprüfung", kind: "Projekt", company_ids: [source, ids.target], trigger_activity_type: "visit", trigger_activity_id: visit })).error).toBeNull();
    }
  }, 30000);

  it("denies rejection and merging to anonymous callers", async () => {
    expect((await client().rpc("reject_pending_company", { _source: ids.invalid })).error).not.toBeNull();
    expect((await client().rpc("merge_companies", { _source: ids.invalid, _target: ids.target })).error).not.toBeNull();
  });
  it("denies rejection and merging to ordinary partners", async () => {
    expect((await client(partnerToken).rpc("reject_pending_company", { _source: ids.invalid })).error).not.toBeNull();
    expect((await client(partnerToken).rpc("merge_companies", { _source: ids.invalid, _target: ids.target })).error).not.toBeNull();
    expect((await client(leadToken).from("companies").select("archived_at").eq("id", ids.invalid).single()).data?.["archived_at"]).toBeNull();
  });
  it("only rejects unarchived, unapproved companies", async () => {
    for (const id of [ids.approved, ids.archived]) {
      expect((await client(leadToken).rpc("reject_pending_company", { _source: id })).error).not.toBeNull();
      expect((await client(leadToken).from("companies").select("id").eq("id", id).single()).data?.["id"]).toBe(id);
    }
  });
  it("rejects self-merge and unavailable targets without archiving the source", async () => {
    const lead = client(leadToken);
    for (const target of [ids.invalid, ids.archived, crypto.randomUUID()]) {
      expect((await lead.rpc("reject_pending_company", { _source: ids.invalid, _target: target })).error).not.toBeNull();
    }
    expect((await lead.from("companies").select("archived_at").eq("id", ids.invalid).single()).data?.["archived_at"]).toBeNull();
  });
  it("transfers every company reference and preserves participant counts when merging", async () => {
    const lead = client(leadToken);
    const before = await lead.from("companies").select("*").eq("id", ids.target).single();
    expect((await lead.rpc("reject_pending_company", { _source: ids.merged, _target: ids.target })).error).toBeNull();
    expect((await lead.from("companies").select("archived_at").eq("id", ids.merged).single()).data?.["archived_at"]).toBeTruthy();
    expect((await lead.from("companies").select("*").eq("id", ids.target).single()).data).toEqual(before.data);
    expect((await lead.from("visits").select("company_id").eq("id", ids.mergeVisit).single()).data?.["company_id"]).toBe(ids.target);
    const event = (await lead.from("events").select("organizer_company_id,organizer_company_ids,cooperation_company_ids").eq("id", ids.mergeEvent).single()).data;
    expect(event?.["organizer_company_id"]).toBe(ids.target);
    expect(event?.["organizer_company_ids"]).toEqual([ids.target]);
    expect(event?.["cooperation_company_ids"]).toEqual([ids.target]);
    expect((await lead.from("projects").select("company_ids,trigger_activity_id").eq("id", ids.mergeProject).single()).data).toEqual({ company_ids: [ids.target], trigger_activity_id: ids.mergeVisit });
    const attendance = (await lead.from("attendance").select("company_id,registered,attended").eq("event_id", ids.mergeEvent)).data ?? [];
    expect(attendance).toHaveLength(1);
    expect(attendance.every((row) => row["company_id"] === ids.target)).toBe(true);
    expect(attendance.reduce((sum, row) => sum + row["registered"], 0)).toBe(8);
    expect(attendance.reduce((sum, row) => sum + row["attended"], 0)).toBe(6);
  }, 15000);
  it("deletes only company-specific visits and attendance while retaining shared events, projects and audit snapshots", async () => {
    const lead = client(leadToken);
    expect((await lead.rpc("reject_pending_company", { _source: ids.deleted })).error).toBeNull();
    expect((await lead.from("companies").select("id").eq("id", ids.deleted)).data).toEqual([]);
    expect((await lead.from("visits").select("id").eq("id", ids.deleteVisit)).data).toEqual([]);
    expect((await lead.from("attendance").select("id").eq("company_id", ids.deleted)).data).toEqual([]);
    expect((await lead.from("attendance").select("registered,attended").eq("event_id", ids.deleteEvent)).data).toEqual([{ registered: 5, attended: 4 }]);
    expect((await lead.from("events").select("organizer_company_id,organizer_company_ids,cooperation_company_ids").eq("id", ids.deleteEvent).single()).data)
      .toEqual({ organizer_company_id: null, organizer_company_ids: [ids.target], cooperation_company_ids: [ids.target] });
    const project = (await lead.from("projects").select("company_ids,trigger_activity_id").eq("id", ids.deleteProject).single()).data;
    expect(project?.["company_ids"]).toEqual([ids.target]);
    expect(project?.["trigger_activity_id"]).toBeNull();
    const audit = await lead.from("audit_log").select("old_data").eq("table_name", "companies").eq("action", "DELETE").eq("row_id", ids.deleted).single();
    expect(audit.error).toBeNull();
    expect(audit.data?.["old_data"]).toMatchObject({ id: ids.deleted });
  }, 15000);
});