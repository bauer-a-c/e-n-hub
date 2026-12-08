import { describe, expect, it } from "vitest";
import { canManageNewsletter, newsletterStatusOptions, emptyNewsletter, newsletterGraphicRequested, newsletterIssueTitle, orderedNewsletterItems, validateNewsletter, wordCount, type NewsletterItem } from "@/lib/newsletter";
const valid = { ...emptyNewsletter, status: "In Bearbeitung", teaser_text: "Kurzer Teaser", title: "Workshop", category: "Information", start_date: "2026-12-01", end_date: "2026-12-03", target_url: "https://example.org", graphic_status: "NEIN" };
describe("Newsletter", () => {
  it("Super-Admins and Newsletter-Admins manage the newsletter", () => { expect(canManageNewsletter(["lead_admin"])).toBe(true); expect(canManageNewsletter(["newsletter_admin"])).toBe(true); expect(canManageNewsletter(["project_lead"])).toBe(false); expect(canManageNewsletter(["partner_admin"])).toBe(false); expect(canManageNewsletter(["partner_user"])).toBe(false); });
  it("only admins may choose Angelegt", () => { expect(newsletterStatusOptions(false)).toEqual(["In Bearbeitung", "Daten vollständig"]); expect(newsletterStatusOptions(true)).toContain("Angelegt"); });
  it("requires a status", () => { expect(validateNewsletter({ ...valid, status: "" })).not.toBeNull(); });
  it("requires teaser text", () => { expect(validateNewsletter({ ...valid, teaser_text: "  " })).not.toBeNull(); });
  it("uses free issue names without automatic months", () => { expect(newsletterIssueTitle({ name: "Sonderausgabe KI" })).toBe("Sonderausgabe KI"); });
  it("automatically counts teaser words", () => { expect(wordCount("Ein kurzer\nText mit  fünf Wörtern")).toBe(6); expect(wordCount("  ")).toBe(0); });
  it("accepts complete contributions", () => { expect(validateNewsletter(valid)).toBeNull(); });
  it("requires title", () => { expect(validateNewsletter({ ...valid, title: "" })).not.toBeNull(); });
  it("requires category", () => { expect(validateNewsletter({ ...valid, category: "" })).not.toBeNull(); });
  it("dates are optional", () => { expect(validateNewsletter({ ...valid, start_date: null, end_date: null })).toBeNull(); });
  it("accepts an end date without a start date", () => { expect(validateNewsletter({ ...valid, start_date: null, end_date: "2026-12-08" })).toBeNull(); });
  it("accepts a start date without an end date", () => { expect(validateNewsletter({ ...valid, start_date: "2026-12-04", end_date: null })).toBeNull(); });
  it("requires target link", () => { expect(validateNewsletter({ ...valid, target_url: "" })).not.toBeNull(); });
  it("rejects unsafe target links", () => { expect(validateNewsletter({ ...valid, target_url: "javascript:alert(1)" })).not.toBeNull(); });
  it("requires explicit graphic choice", () => { expect(emptyNewsletter.graphic_status).toBe(""); expect(validateNewsletter({ ...valid, graphic_status: "" })).not.toBeNull(); });
  it("allows an empty graphic link for Ja", () => { expect(validateNewsletter({ ...valid, graphic_status: "JA" })).toBeNull(); expect(validateNewsletter({ ...valid, graphic_status: "JA", graphic_path_or_note: "  " })).toBeNull(); expect(validateNewsletter({ ...valid, graphic_status: "JA", graphic_path_or_note: "https://example.org/graphic" })).toBeNull(); });
  it("rejects unsafe graphic links", () => { expect(validateNewsletter({ ...valid, graphic_status: "JA", graphic_path_or_note: "javascript:alert(1)" })).not.toBeNull(); });
  it("Beantragt needs no graphic link and activates warning", () => { expect(validateNewsletter({ ...valid, graphic_status: "BEANTRAGT" })).toBeNull(); expect(newsletterGraphicRequested({ graphic_status: "BEANTRAGT" })).toBe(true); expect(newsletterGraphicRequested({ graphic_status: "JA" })).toBe(false); expect(newsletterGraphicRequested({ graphic_status: "NEIN" })).toBe(false); });
  it("rejects reversed date ranges", () => { expect(validateNewsletter({ ...valid, start_date: "2026-12-03", end_date: "2026-12-01" })).not.toBeNull(); });
  it("orders contributions by end date without mutating input", () => {
    const a = { ...valid, id: "a", end_date: "2026-12-05" } as NewsletterItem;
    const b = { ...valid, id: "b" } as NewsletterItem;
    const source = [b, a]; expect(orderedNewsletterItems(source).map((item) => item.id)).toEqual(["a", "b"]); expect(source[0]).toBe(b);
  });
});

import { newsletterLimitReached, parseArticleLimit, newsletterStatusLabel, defaultArticleLimit } from "@/lib/newsletter";
describe("article limit", () => {
  it("defaults to nine", () => expect(defaultArticleLimit).toBe(9));
  it("blocks at the limit", () => { expect(newsletterLimitReached(8, 9)).toBe(false); expect(newsletterLimitReached(9, 9)).toBe(true); });
  it("accepts only whole numbers from 1", () => { expect(parseArticleLimit("12")).toBe(12); expect(parseArticleLimit("0")).toBeNull(); expect(parseArticleLimit("2.5")).toBeNull(); });
  it("labels Angelegt as In Newsletter eingetragen", () => expect(newsletterStatusLabel("Angelegt")).toBe("In Newsletter eingetragen"));
});
