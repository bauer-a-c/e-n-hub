import { describe, expect, it } from "vitest";
import { availableDashboardBlocks, visibleDashboardLayout } from "@/lib/dashboardBlocks";

describe("Dashboard-Verfügbarkeit", () => {
  it("stellt ohne Einschränkungen alle bestehenden Bausteine bereit", () => {
    expect(availableDashboardBlocks()).toEqual(["kpi", "overview", "partners", "documents", "status", "noshow"]);
  });
  it("bietet nicht verfügbare Bausteine nicht zum Hinzufügen an", () => {
    expect(availableDashboardBlocks({ unavailable: ["noshow", "kpi"] })).toEqual(["overview", "partners", "documents", "status"]);
  });
  it("blendet nicht verfügbare Bausteine aus bestehenden Dashboards aus", () => {
    expect(visibleDashboardLayout(["status", "kpi", "noshow"], { unavailable: ["kpi", "noshow"] })).toEqual(["status"]);
  });
  it("behält die persönliche Reihenfolge beim erneuten Freigeben bei", () => {
    const layout = ["noshow", "status", "kpi"];
    visibleDashboardLayout(layout, { unavailable: ["noshow"] });
    expect(visibleDashboardLayout(layout)).toEqual(["noshow", "status", "kpi"]);
  });
});