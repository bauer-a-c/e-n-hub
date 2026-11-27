import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PartnersBlock } from "@/components/hub/PartnerProfiles";

const { items, orgs } = vi.hoisted(() => ({
  items: [
    { id: "1", first_name: "Max", last_name: "Muster", initials: "MM", org_id: "o1", responsibility: "Workshops", hub_role: "Koordination", phone: "+49 821 123456", email: "max.muster@bildungswerk.de" },
    { id: "2", first_name: "Zoe", last_name: "Bauer", initials: "ZB", org_id: "o2", responsibility: "Besuche", hub_role: "Partner" },
  ],
  orgs: [{ id: "o1", name: "Bildungswerk" }, { id: "o2", name: "Wirtschaftsförderung" }],
}));

vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({}) } }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({ invalidateQueries: vi.fn() }), useQuery: () => ({ data: [] }) }));
vi.mock("@/lib/hub", () => ({ useSetting: () => ({ data: { items } }), useOrgs: () => orgs }));
vi.mock("@/components/hub/Fields", () => ({ OptionSelect: () => null }));

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe("dashboard partner overview filter", () => {
  it("lists every organization and shows all sections at first", () => {
    render(<PartnersBlock />);
    expect(screen.getByRole("button", { name: "Alle Organisationen" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Bildungswerk" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText("Max Muster")).toBeInTheDocument();
    expect(screen.getByText("Zoe Bauer")).toBeInTheDocument();
  });

  it("shows only the selected organization until all are chosen again", () => {
    render(<PartnersBlock />);
    fireEvent.click(screen.getByRole("button", { name: "Bildungswerk" }));
    expect(screen.getByRole("button", { name: "Bildungswerk" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Max Muster")).toBeInTheDocument();
    expect(screen.queryByText("Zoe Bauer")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Alle Organisationen" }));
    expect(screen.getByText("Zoe Bauer")).toBeInTheDocument();
  });

  it("links the stored phone number and e-mail inside the profile card", () => {
    render(<PartnersBlock />);
    const phone = screen.getByRole("link", { name: "+49 821 123456" });
    const mail = screen.getByRole("link", { name: "max.muster@bildungswerk.de" });
    expect(phone).toHaveAttribute("href", "tel:+49821123456");
    expect(mail).toHaveAttribute("href", "mailto:max.muster@bildungswerk.de");
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });
});
