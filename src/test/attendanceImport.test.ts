import { describe, it, expect } from "vitest";
import { parseParticipantList } from "@/lib/attendanceImport";

const head = ["Anrede", "Vorname", "Name", "E-Mail", "Firma", "PLZ", "Ort", "Einladungsstatus"];
const orgs = [{ name: "Wirtschaftsförderung Augsburg", code: "WHF" }];
const cos = [{ id: "c1", name: "Muster GmbH", city: "86150" }, { id: "c2", name: "Beispielwerk AG", city: "86000" }];

describe("Teilnehmerliste einlesen", () => {
  it("meldet fehlende Spalten", () => {
    expect(parseParticipantList([["Firma", "PLZ"]], orgs, cos).error).toContain("Ort, Einladungsstatus");
  });
  it("zählt nur zugesagt, je Unternehmen, und lässt Projektpartner aus", () => {
    const r = parseParticipantList([head,
      ["", "A", "B", "a@x.de", "Muster GmbH", "86150", "Augsburg", "zugesagt"],
      ["", "C", "D", "c@x.de", "Muster GmbH", "86150", "Augsburg", "zugesagt"],
      ["", "E", "F", "e@x.de", "Muster GmbH", "86150", "Augsburg", "abgesagt"],
      ["", "G", "H", "g@x.de", "WHF", "86150", "Augsburg", "zugesagt"],
      ["", "I", "J", "i@x.de", "Neu KG", "80331", "München", "zugesagt"]], orgs, cos);
    expect(r.skippedPartners).toBe(1);
    expect(r.skippedStatus).toBe(1);
    expect(r.groups.map((g) => [g.name, g.registered, g.matchId])).toEqual([["Muster GmbH", 2, "c1"], ["Neu KG", 1, null]]);
  });
  it("erkennt Schreibvarianten mit gleicher PLZ als Treffer und schlägt ähnliche vor", () => {
    const r = parseParticipantList([head, ["", "", "", "", "Muster", "86150", "", "zugesagt"], ["", "", "", "", "Beispielwerk Holding", "86000", "", "zugesagt"]], orgs, cos);
    expect(r.groups[0]!.matchId).toBe("c1");
    expect(r.groups[1]!.suggestions).toEqual(["c2"]);
  });
  it("Unternehmensimport braucht keinen Einladungsstatus", () => {
    const r = parseParticipantList([["Firma", "PLZ", "Ort"], ["Neu KG", "80331", "München"]], orgs, cos, false);
    expect(r.error).toBeNull(); expect(r.groups).toHaveLength(1);
  });
});
