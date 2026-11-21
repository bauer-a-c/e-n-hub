import { describe, expect, it } from "vitest";
import { initialActivityPartners } from "@/lib/activityPartners";

describe("responsible partner default", () => {
  it("preselects the user's organization for a new activity", () => {
    expect(initialActivityPartners("user-organization")).toEqual(["user-organization"]);
  });
  it("does not select a different organization when the user has none", () => {
    expect(initialActivityPartners(null)).toEqual([]);
    expect(initialActivityPartners(undefined)).toEqual([]);
  });
});