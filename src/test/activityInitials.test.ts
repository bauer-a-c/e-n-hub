import { describe, expect, it } from "vitest";
import { availableInitials, initialActivityInitials, mergeInitials } from "@/lib/activityInitials";

describe("activity initials", () => {
  it("preselects the signed-in person's initials", () => {
    expect(initialActivityInitials("LS")).toEqual(["LS"]);
    expect(initialActivityInitials(null)).toEqual([]);
  });
  it("adds workshop initials without duplicates", () => {
    expect(mergeInitials(["LS"], ["AB", "LS"])).toEqual(["LS", "AB"]);
  });
  it("hides selected initials from the list until deselected", () => {
    expect(availableInitials(["AB", "LS", "MK"], ["LS"])).toEqual(["AB", "MK"]);
  });
});
