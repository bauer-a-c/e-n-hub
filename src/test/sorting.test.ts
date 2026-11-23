import { describe, expect, it } from "vitest";
import { activityEndDate, alphabetical, latestFirst, sortedOptions } from "@/lib/sorting";
import { titleSuggestions } from "@/lib/titleSearch";

describe("requested ordering", () => {
  it("orders company names alphabetically with German umlauts and numbers without mutating input", () => {
    const companies = [{ name: "Zebra" }, { name: "Ölwerk" }, { name: "Ähren" }, { name: "alpha 10" }, { name: "Alpha 2" }];
    expect(alphabetical(companies, (c) => c.name).map((c) => c.name)).toEqual(["Ähren", "Alpha 2", "alpha 10", "Ölwerk", "Zebra"]);
    expect(companies.map((c) => c.name)).toEqual(["Zebra", "Ölwerk", "Ähren", "alpha 10", "Alpha 2"]);
  });
  it("sorts selection labels rather than IDs and leaves all-options first", () => {
    expect(sortedOptions([{ value: "1", label: "WHF" }, { value: "2", label: "BIWE" }, { value: "__all", label: "Alle" }, { value: "3", label: "HNFIZ" }]).map((o) => o.label)).toEqual(["Alle", "BIWE", "HNFIZ", "WHF"]);
  });
  it("sorts workshop and event rows by end date, falling back to start date", () => {
    const rows = [
      { title: "Kurz", date_from: "2026-11-20", date_to: null },
      { title: "Lang", date_from: "2026-11-01", date_to: "2026-11-23" },
      { title: "Alt", date_from: "2026-10-01", date_to: "2026-10-15" },
    ];
    expect(latestFirst(rows, activityEndDate, (r) => r.title).map((r) => r.title)).toEqual(["Lang", "Kurz", "Alt"]);
  });
  it("orders mixed activities by event end, visit date and project report date", () => {
    const rows = [
      { title: "Projekt", report_date: "2026-11-21" },
      { title: "Besuch", visit_date: "2026-11-22" },
      { title: "Workshop", date_from: "2026-11-01", date_to: "2026-11-23" },
    ];
    expect(latestFirst(rows, activityEndDate, (r) => r.title).map((r) => r.title)).toEqual(["Workshop", "Besuch", "Projekt"]);
  });
  it("uses labels to break date ties and puts missing dates last", () => {
    const rows = [{ title: "Z", visit_date: "2026-11-23" }, { title: "Ohne" }, { title: "A", report_date: "2026-11-23" }];
    expect(latestFirst(rows, activityEndDate, (r) => r.title).map((r) => r.title)).toEqual(["A", "Z", "Ohne"]);
  });
  it("orders title suggestions alphabetically rather than by entry date", () => {
    expect(titleSuggestions(["Workshop Z", "Workshop Ä", "Workshop A"], "work")).toEqual(["Workshop A", "Workshop Ä", "Workshop Z"]);
  });
});