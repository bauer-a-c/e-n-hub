import { describe, it, expect } from "vitest";
import { isUrl } from "@/lib/urls";
describe("isUrl", () => {
  it("accepts https link", () => expect(isUrl("https://sharepoint.com/doc")).toBe(true));
  it("rejects plain text", () => expect(isUrl("abc")).toBe(false));
  it("rejects host without TLD", () => expect(isUrl("https://abc")).toBe(false));
});
