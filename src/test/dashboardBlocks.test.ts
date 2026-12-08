import { describe, expect, it } from "vitest";
import { availableDashboardBlocks, visibleDashboardLayout } from "@/lib/dashboardBlocks";

describe("Dashboard-Verfügbarkeit", () => {
  it("stellt ohne Einschränkungen alle bestehenden Bausteine bereit", () => {
    expect(availableDashboardBlocks()).toEqual(["kpi", "overview", "partners", "advisory", "documents", "status", "calendar"]);
  });
  it("bietet nicht verfügbare Bausteine nicht zum Hinzufügen an", () => {
    expect(availableDashboardBlocks({ unavailable: ["noshow", "kpi"] })).toEqual(["overview", "partners", "advisory", "documents", "status", "calendar"]);
  });
  it("blendet nicht verfügbare Bausteine aus bestehenden Dashboards aus", () => {
    expect(visibleDashboardLayout(["status", "kpi", "noshow"], { unavailable: ["kpi", "noshow"] })).toEqual(["status"]);
  });
  it("behält die persönliche Reihenfolge beim erneuten Freigeben bei", () => {
    const layout = ["documents", "status", "kpi"];
    visibleDashboardLayout(layout, { unavailable: ["documents"] });
    expect(visibleDashboardLayout(layout)).toEqual(["documents", "status", "kpi"]);
  });
  it("entfernt den No-Show-Baustein auch aus alten persönlichen Layouts dauerhaft", () => {
    expect(visibleDashboardLayout(["noshow", "status", "kpi"])).toEqual(["status", "kpi"]);
    expect(availableDashboardBlocks({ unavailable: [] })).not.toContain("noshow");
  });
});