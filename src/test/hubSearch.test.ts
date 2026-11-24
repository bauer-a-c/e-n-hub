import { describe, expect, it } from "vitest";
import { buildHubSearchIndex, searchHub, type SearchData } from "@/lib/hubSearch";

const data: SearchData = {
  companies: [{ id: "c1", name: "Zukunft GmbH", city: "74072", place: "Heilbronn" }, { id: "archived", name: "Archivunternehmen", archived_at: "2026-11-24" }],
  visits: [{ id: "v1", company_id: "c1", visit_date: "2026-11-24" }],
  events: [{ id: "e1", title: "Workshop Transformation", kind: "workshop", date_from: "2026-11-24", date_to: "2026-11-25" }],
  projects: [{ id: "p1", title: "Förderskizze", company_ids: ["c1"], report_date: "2026-11-24" }],
  items: [{ id: "n1", title: "Neue Angebote", issue_id: "i1" }, { id: "n2", title: "Alter Beitrag", issue_id: "i2" }],
  issues: [{ id: "i1", name: "Dezember", deadline: "2026-12-01" }, { id: "i2", name: "Alte Ausgabe", archived_at: "2026-11-24" }],
};
const index = buildHubSearchIndex(data, [{ to: "/dashboard", label: "Dashboard" }]);
describe("hub-wide search", () => {
  it("finds companies by name, postcode and place", () => {
    for (const query of ["ZUKUNFT", "74072", "Heilbronn"]) expect(searchHub(index, query).some((row) => row.kind === "company" && row.id === "c1")).toBe(true);
  });
  it("finds visits by company and German or ISO date", () => {
    for (const query of ["Zukunft", "24.11.2026", "2026-11-24"]) expect(searchHub(index, query).some((row) => row.kind === "visit" && row.id === "v1")).toBe(true);
  });
  it("finds projects by linked companies", () => { expect(searchHub(index, "Zukunft").some((row) => row.kind === "project" && row.id === "p1")).toBe(true); });
  it("finds newsletter contributions by issue name", () => { expect(searchHub(index, "Dezember").map((row) => row.id)).toEqual(["i1", "n1"]); });
  it("excludes archived entries and contributions of archived issues", () => { expect(index.map((row) => row.id)).not.toContain("archived"); expect(index.map((row) => row.id)).not.toContain("n2"); expect(index.map((row) => row.id)).not.toContain("i2"); });
  it("matches all words regardless of order and excludes nonmatches", () => { expect(searchHub(index, "  TRANSFORMATION workshop ").map((row) => row.id)).toEqual(["e1"]); expect(searchHub(index, "workshop unrelated")).toEqual([]); expect(searchHub(index, " ")).toEqual([]); });
  it("finds navigation areas and preserves their destination", () => { expect(searchHub(index, "dash")[0]).toMatchObject({ kind: "area", to: "/dashboard" }); });
  it("sorts suggestions alphabetically without mutating the index", () => {
    const source = [ { id: "z", kind: "area" as const, title: "Zebra", group: "Bereiche", terms: "test", subtitle: "" }, { id: "a", kind: "area" as const, title: "Alpha", group: "Bereiche", terms: "test", subtitle: "" } ];
    expect(searchHub(source, "test").map((row) => row.title)).toEqual(["Alpha", "Zebra"]); expect(source[0]?.title).toBe("Zebra");
  });
});