import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { CompanyDialog } from "@/components/hub/CompanyDialog";

const { update, errorToast } = vi.hoisted(() => ({ update: vi.fn(), errorToast: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ update }) } }));
vi.mock("sonner", () => ({ toast: { error: errorToast, success: vi.fn() } }));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({ invalidateQueries: vi.fn() }) }));
vi.mock("@/lib/hub", () => ({ useCompanies: () => ({ data: [] }), useOptions: () => [] }));
vi.mock("@/lib/useWz", () => ({ useWz: () => ({ options: [] }) }));
vi.mock("@/components/hub/Fields", () => ({
  Field: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  OptionSelect: () => null,
}));

afterEach(() => { cleanup(); vi.clearAllMocks(); });

async function save(agreement: boolean, link: string) {
  update.mockReturnValue({ eq: () => ({ select: () => ({ single: async () => ({ error: { message: "Test stop" }, data: null }) }) }) });
  render(<CompanyDialog open onOpenChange={vi.fn()} company={{ id: "test-company", company_no: 1, name: "Testunternehmen", city: "86150", place: "Augsburg", industry: "10", org_type: "Unternehmen", size: "KMU", coop_agreement: agreement, coop_link: link }} />);
  fireEvent.click(screen.getByRole("button", { name: "Speichern" }));
  await waitFor(() => expect(update.mock.calls.length + errorToast.mock.calls.length).toBeGreaterThan(0));
}

describe("Cooperation agreement link", () => {
  it("blocks saving with agreement yes and an empty link", async () => {
    await save(true, "   ");
    expect(update).not.toHaveBeenCalled();
    expect(errorToast).toHaveBeenCalledWith("Bitte den SharePoint-Link zur Kooperationsvereinbarung angeben.");
  });
  it("blocks saving with agreement yes and an invalid URL", async () => {
    await save(true, "keine-url");
    expect(update).not.toHaveBeenCalled();
  });
  it("accepts and trims a valid link with agreement yes", async () => {
    await save(true, " https://example.sharepoint.com/vereinbarung ");
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ coop_agreement: true, coop_link: "https://example.sharepoint.com/vereinbarung" }));
  });
  it("allows agreement no without a link", async () => {
    await save(false, "");
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ coop_agreement: false, coop_link: null }));
  });
});