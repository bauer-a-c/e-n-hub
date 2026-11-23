import { describe, expect, it } from "vitest";
import { canCreateNewsletterIssue, emptyNewsletter, orderedNewsletterItems, validateNewsletter, wordCount, type NewsletterItem } from "@/lib/newsletter";

describe("Newsletter", () => {
  it("only project lead admins create issues", () => { expect(canCreateNewsletterIssue("lead_admin")).toBe(true); expect(canCreateNewsletterIssue("partner_admin")).toBe(false); expect(canCreateNewsletterIssue("partner_user")).toBe(false); });
  it("automatically counts teaser words", () => { expect(wordCount("Ein kurzer\nText mit  fünf Wörtern")).toBe(6); expect(wordCount("  ")).toBe(0); });
  it("allows undated information as in the template", () => { expect(validateNewsletter({ ...emptyNewsletter, title: "Mobilitätsnavigator" })).toBeNull(); });
  it("requires a title", () => { expect(validateNewsletter(emptyNewsletter)).not.toBeNull(); });
  it("rejects unsafe target links", () => { expect(validateNewsletter({ ...emptyNewsletter, title: "Workshop", target_url: "javascript:alert(1)" })).not.toBeNull(); expect(validateNewsletter({ ...emptyNewsletter, title: "Workshop", target_url: "https://example.org" })).toBeNull(); });
  it("rejects reversed date ranges", () => { expect(validateNewsletter({ ...emptyNewsletter, title: "Workshop", start_date: "2026-12-03", end_date: "2026-12-01" })).not.toBeNull(); });
  it("orders dated contributions by end date without mutating input", () => {
    const a = { ...emptyNewsletter, id: "a", start_date: "2026-12-01", end_date: "2026-12-05" } as NewsletterItem;
    const b = { ...emptyNewsletter, id: "b", start_date: "2026-12-03" } as NewsletterItem;
    const source = [b, a]; expect(orderedNewsletterItems(source).map((item) => item.id)).toEqual(["a", "b"]); expect(source[0]).toBe(b);
  });
});