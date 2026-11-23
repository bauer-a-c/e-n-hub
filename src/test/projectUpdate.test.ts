import { describe, expect, it } from "vitest";
import { projectUpdateFields } from "@/lib/projectUpdate";

describe("Project update notes", () => {
  it("does not submit an update when creating a project or sketch", () => {
    expect(projectUpdateFields(undefined, "Update vorhanden")).toEqual({});
  });
  it("stores the free text when editing an existing entry", () => {
    expect(projectUpdateFields("existing-project", "  Förderantrag eingereicht.\nRückmeldung folgt.  ")).toEqual({ update_note: "Förderantrag eingereicht.\nRückmeldung folgt." });
  });
  it("clears the update when the text is removed", () => {
    expect(projectUpdateFields("existing-sketch", "   ")).toEqual({ update_note: null });
  });
});