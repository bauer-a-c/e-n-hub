import { describe, expect, it } from "vitest";
import { canContributeNewsletter, newsletterDeadlinePassed, orderedNewsletterIssues, type NewsletterIssue } from "@/lib/newsletter";
const open = { deadline: "2026-12-01", closed_at: null, archived_at: null };
describe("Newsletter lifecycle", () => {
  it("allows normal users through the entire German deadline day", () => {
    expect(canContributeNewsletter("partner_user", open, new Date("2026-12-01T22:59:59Z"))).toBe(true);
    expect(canContributeNewsletter("partner_user", open, new Date("2026-12-01T23:00:00Z"))).toBe(false);
  });
  it("locks both partner roles after the deadline", () => {
    const now = new Date("2026-12-02T09:00:00Z");
    expect(newsletterDeadlinePassed(open, now)).toBe(true);
    expect(canContributeNewsletter("partner_user", open, now)).toBe(false);
    expect(canContributeNewsletter("partner_admin", open, now)).toBe(false);
    expect(canContributeNewsletter("lead_admin", open, now, true)).toBe(true);
  });
  it("locks published issues for normal users, preserving lead access", () => {
    const issue = { ...open, closed_at: "2026-11-23T16:00:00Z" };
    const now = new Date("2026-11-23T17:00:00Z");
    expect(canContributeNewsletter("partner_user", issue, now)).toBe(false);
    expect(canContributeNewsletter("partner_admin", issue, now)).toBe(false);
    expect(canContributeNewsletter("lead_admin", issue, now, true)).toBe(true);
  });
  it("never allows contributions into archived issues or signed out", () => {
    expect(canContributeNewsletter("lead_admin", { ...open, archived_at: "2026-11-23T16:00:00Z" }, new Date(), true)).toBe(false);
    expect(canContributeNewsletter(undefined, open)).toBe(false);
  });
  it("uses saved manual order rather than alphabetic order without mutating input", () => {
    const source = [{ id: "a", name: "Alpha", sort_order: 2 }, { id: "z", name: "Zeta", sort_order: 1 }] as NewsletterIssue[];
    expect(orderedNewsletterIssues(source).map((i) => i.id)).toEqual(["z", "a"]);
    expect(source.map((i) => i.id)).toEqual(["a", "z"]);
  });
});