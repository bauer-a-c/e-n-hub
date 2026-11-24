import { describe, expect, it } from "vitest";
import { alphabeticalAttendance } from "@/lib/attendanceSorting";

describe("alphabetical attendance", () => {
  const companies = [{ id: "z", name: "Zebra" }, { id: "a", name: "Äpfel" }, { id: "b", name: "Berg" }];
  it("sorts companies by German company name rather than attendance counts", () => {
    const rows = [{ company_id: "z", attended: 100 }, { company_id: "b", attended: 20 }, { company_id: "a", attended: 1 }];
    expect(alphabeticalAttendance(rows, companies).map(({ row }) => row.company_id)).toEqual(["a", "b", "z"]);
    expect(rows.map((row) => row.company_id)).toEqual(["z", "b", "a"]);
  });
  it("retains original draft indices and counts after sorting", () => {
    const rows = [{ company_id: "z", registered: 8 }, { company_id: "a", registered: 3 }];
    expect(alphabeticalAttendance(rows, companies)).toEqual([{ row: rows[1], index: 1 }, { row: rows[0], index: 0 }]);
  });
  it("keeps new empty rows last and sorts entries without a company by their type", () => {
    const rows = [{ company_id: null, no_company_type: null }, { company_id: null, no_company_type: "Verband" }, { company_id: "z" }, { company_id: null, no_company_type: "Hochschule" }];
    expect(alphabeticalAttendance(rows, companies).map(({ index }) => index)).toEqual([3, 1, 2, 0]);
  });
});