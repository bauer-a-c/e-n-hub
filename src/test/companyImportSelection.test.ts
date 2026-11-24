import { describe, expect, it } from "vitest";
import { importCreationPlan, NEW_COMPANY, resolveImportedAttendance } from "@/lib/companyImportSelection";

describe("Unternehmen im Import überspringen", () => {
  it("legt ein übersprungenes Unternehmen nicht an", () => {
    expect(importCreationPlan([NEW_COMPANY, NEW_COMPANY, NEW_COMPANY], ["A", "B", "C"], [1]))
      .toEqual([{ groupIndex: 0, draft: "A" }, { groupIndex: 2, draft: "C" }]);
  });
  it("zählt weder das übersprungene Unternehmen noch seine Teilnahmen", () => {
    expect(resolveImportedAttendance([{ registered: 3 }, { registered: 7 }, { registered: 2 }],
      [NEW_COMPANY, NEW_COMPANY, NEW_COMPANY], new Map([[0, "A"], [2, "C"]]), [1]))
      .toEqual([{ company_id: "A", registered: 3 }, { company_id: "C", registered: 2 }]);
  });
  it("behält bestehende Zuordnungen und summiert deren Teilnahmen", () => {
    expect(resolveImportedAttendance([{ registered: 2 }, { registered: 5 }, { registered: 4 }, { registered: 1 }],
      ["existing", NEW_COMPANY, "existing", NEW_COMPANY], new Map([[3, "new"]]), [0]))
      .toEqual([{ company_id: "existing", registered: 6 }, { company_id: "new", registered: 1 }]);
  });
  it("kann alle neuen Unternehmen ohne Anlage oder Zählung überspringen", () => {
    expect(importCreationPlan([NEW_COMPANY], ["A"], [0])).toEqual([]);
    expect(resolveImportedAttendance([{ registered: 9 }], [NEW_COMPANY], new Map(), [0])).toEqual([]);
  });
  it("nimmt ein beim Zurückgehen nicht mehr übersprungenes Unternehmen wieder auf", () => {
    expect(importCreationPlan([NEW_COMPANY], ["A"], [])).toEqual([{ groupIndex: 0, draft: "A" }]);
  });
  it("bricht bei fehlender nicht übersprungener Zuordnung ab", () => {
    expect(() => resolveImportedAttendance([{ registered: 1 }], [NEW_COMPANY], new Map(), [])).toThrow();
  });
});