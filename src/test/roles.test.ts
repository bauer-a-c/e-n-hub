import { describe, expect, it } from "vitest";
import { canEdit, highestRole } from "@/lib/hub";

describe("Rollen", () => {
  it("Berechtigung folgt immer der höchsten Rolle", () => {
    expect(highestRole(["project_lead", "lead_admin"])).toBe("lead_admin");
    expect(highestRole(["partner_user", "project_lead"])).toBe("project_lead");
    expect(highestRole([])).toBe("partner_user");
  });
  it("Projektleitung darf Einträge aller Organisationen bearbeiten", () => {
    const me = { role: "project_lead" as const, user: { id: "a" }, profile: { org_id: "o1" } };
    expect(canEdit(me, { created_by: "b", created_by_org: "o2" })).toBe(true);
  });
  it("Partner-Admin nur eigene Organisation", () => {
    const me = { role: "partner_admin" as const, user: { id: "a" }, profile: { org_id: "o1" } };
    expect(canEdit(me, { created_by: "b", created_by_org: "o2" })).toBe(false);
  });
});
