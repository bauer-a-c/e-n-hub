import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { EventDialog } from "@/routes/_authenticated/veranstaltungen";

const { insert, errorToast } = vi.hoisted(() => ({ insert: vi.fn(), errorToast: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ insert }) } }));
vi.mock("sonner", () => ({ toast: { error: errorToast, success: vi.fn() } }));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({ invalidateQueries: vi.fn() }), useQuery: () => ({ data: [] }) }));
vi.mock("@/lib/hub", () => ({ useCompanies: () => ({ data: [] }), useOrgs: () => [], useOptions: () => [] }));
vi.mock("@/lib/workPackages", () => ({ useWorkPackages: () => [], useSubItems: () => [] }));
vi.mock("@/components/hub/ParticipantListUpload", () => ({ ParticipantListUpload: () => null }));
vi.mock("@/components/hub/Fields", () => ({
  Field: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  OptionSelect: () => null, OrgMultiSelect: () => null, InitialsMultiSelect: () => null,
  CompanySearch: () => null, CompanyMultiSearch: () => null,
}));

afterEach(() => { cleanup(); vi.clearAllMocks(); });

const base = {
  kind: "veranstaltung", event_mode: "aktiv", title: "Testangebot", date_from: "2026-11-20",
  responsible_initials: ["LS"], partner_org_ids: ["partner"], work_package: "AP1", sub_item: "1.1",
  format: "Präsenz", topic: "Transformation", attendance: [{ company_id: "company", no_company_type: null, registered: 2, attended: 1 }],
};

async function save(ev: Record<string, unknown>) {
  insert.mockReturnValue({ select: () => ({ single: async () => ({ error: { message: "Test stop" }, data: null }) }) });
  render(<EventDialog ev={ev} onClose={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Speichern" }));
  await waitFor(() => expect(insert.mock.calls.length + errorToast.mock.calls.length).toBeGreaterThan(0));
}

describe("Event form rules", () => {
  it("accepts active events without a participant list link", async () => {
    await save(base);
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ signature_list_url: null }));
  });
  it("preserves an optional active-event link", async () => {
    await save({ ...base, signature_list_url: "https://example.com/teilnehmerliste" });
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ signature_list_url: "https://example.com/teilnehmerliste" }));
  });
  it("rejects an invalid optional link", async () => {
    await save({ ...base, signature_list_url: "keine-url" });
    expect(insert).not.toHaveBeenCalled();
  });
  it("requires the signed list link for workshops", async () => {
    await save({ ...base, kind: "workshop", run_no: 1, feedback_link: "https://forms.office.com/example", satisfaction: 4 });
    expect(insert).not.toHaveBeenCalled();
  });
  it("retains passive-event organizer and reach", async () => {
    await save({ ...base, event_mode: "passiv", organizer_company_ids: ["organizer"], reached_estimate: 42, attendance: [] });
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ organizer_company_ids: ["organizer"], reached_estimate: 42, signature_list_url: null }));
  });
  it("requires a passive-event organizer", async () => {
    await save({ ...base, event_mode: "passiv", reached_estimate: 42, attendance: [] });
    expect(insert).not.toHaveBeenCalled();
  });
  it("requires a passive-event reach estimate", async () => {
    await save({ ...base, event_mode: "passiv", organizer_company_ids: ["organizer"], attendance: [] });
    expect(insert).not.toHaveBeenCalled();
  });
});