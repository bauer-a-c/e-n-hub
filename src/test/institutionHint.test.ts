import { describe, expect, it } from "vitest";
import { looksLikeInstitution } from "@/lib/institutionHint";

describe("looksLikeInstitution", () => {
  it("erkennt kommunale Begriffe", () => {
    for (const n of ["Stadt Heilbronn", "Gemeinde Talheim", "Landkreis Heilbronn", "Landratsamt Hohenlohekreis", "Kommune X", "Stadtverwaltung Öhringen", "Handwerksverband"]) expect(looksLikeInstitution(n)).toBe(true);
  });
  it("ignoriert normale Unternehmen", () => {
    for (const n of ["Muster GmbH", "Bosch AG", "", null]) expect(looksLikeInstitution(n)).toBe(false);
  });
});
