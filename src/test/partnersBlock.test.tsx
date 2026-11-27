import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PartnersBlock } from "@/components/hub/PartnerProfiles";

const { items, orgs } = vi.hoisted(() => ({
  items: [
    { id: "1", first_name: "Max", last_name: "Muster", initials: "MM", org_id: "o1", responsibility: "Workshops", hub_role: "Koordination" },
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
});
