import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ParticipantListUpload } from "@/components/hub/ParticipantListUpload";

const { insert, errorToast } = vi.hoisted(() => ({ insert: vi.fn(), errorToast: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ insert }) } }));
vi.mock("sonner", () => ({ toast: { error: errorToast, success: vi.fn() } }));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({ invalidateQueries: vi.fn() }), useQuery: () => ({ data: [] }) }));
vi.mock("@/lib/hub", () => ({
  useCompanies: () => ({ data: [] }), useOrgs: () => [],
  useOptions: (key: string) => key === "size" ? ["KMU"] : ["Unternehmen"],
}));
vi.mock("@/lib/useWz", () => ({ useWz: () => ({ options: ["28"] }) }));
vi.mock("exceljs", () => ({ default: { Workbook: class {
  xlsx = { load: async () => {} };
  worksheets = [{ eachRow: (_options: unknown, cb: (row: { values: string[] }) => void) => {
    cb({ values: ["", "Firma", "PLZ", "Ort"] });
    cb({ values: ["", "Test Alpha", "89073", "Ulm"] });
    cb({ values: ["", "Test Beta", "70173", "Stuttgart"] });
    cb({ values: ["", "Test Gamma", "68159", "Mannheim"] });
  } }];
} } }));

// Exercise the real dropdown's internal state, not a simplified select mock.
Object.defineProperty(window, "PointerEvent", { value: MouseEvent, configurable: true });
HTMLElement.prototype.hasPointerCapture = () => false;
HTMLElement.prototype.setPointerCapture = () => {};
HTMLElement.prototype.releasePointerCapture = () => {};
HTMLElement.prototype.scrollIntoView = () => {};

afterEach(() => { cleanup(); vi.clearAllMocks(); });

async function choose(index: number, value: string) {
  const trigger = screen.getAllByRole("combobox")[index];
  if (!trigger) throw new Error("Missing dropdown");
  fireEvent.keyDown(trigger, { key: "Enter" });
  fireEvent.click(await screen.findByRole("option", { name: value }));
}

async function startImport() {
  const { container } = render(<ParticipantListUpload open onOpenChange={vi.fn()} mode="companies" />);
  const input = container.ownerDocument.querySelector('input[type="file"]');
  if (!input) throw new Error("Missing upload input");
  const file = new File(["test"], "companies.xlsx");
  Object.defineProperty(file, "arrayBuffer", { value: async () => new ArrayBuffer(0) });
  fireEvent.change(input, { target: { files: [file] } });
  fireEvent.click(await screen.findByRole("button", { name: "Weiter (3 neu anlegen)" }));
  await choose(0, "28");
  await choose(1, "KMU");
  await choose(2, "Unternehmen");
  fireEvent.click(screen.getByRole("button", { name: "Speichern und weiter" }));
  await waitFor(() => expect(screen.getByDisplayValue("Test Beta")).toBeInTheDocument());
}

describe("Sequential company import", () => {
  it("skips an incomplete company without inserting it or validating its fields", async () => {
    await startImport();
    fireEvent.click(screen.getByRole("button", { name: "Überspringen" }));
    expect(screen.getByDisplayValue("Test Gamma")).toBeInTheDocument();
    expect(errorToast).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Zurück" }));
    expect(screen.getByDisplayValue("Test Beta")).toBeInTheDocument();
  });
  it.each([["WZ", 0], ["KMU-Status", 1], ["Organisationstyp", 2]] as const)("does not carry %s to the next company", async (_field, index) => {
    await startImport();
    const select = screen.getAllByRole("combobox")[index];
    if (!select) throw new Error("Missing dropdown");
    // Radix's trigger has no value when its selection is empty.
    expect(select).toHaveAttribute("data-placeholder");
    expect(insert).not.toHaveBeenCalled();
  });

  it("requires new selections, accepts identical values, and retains the earlier company's own draft", async () => {
    await startImport();
    fireEvent.click(screen.getByRole("button", { name: "Speichern und weiter" }));
    expect(errorToast).toHaveBeenCalledOnce();
    expect(screen.getByDisplayValue("Test Beta")).toBeInTheDocument();
    await choose(0, "28");
    await choose(1, "KMU");
    await choose(2, "Unternehmen");
    fireEvent.click(screen.getByRole("button", { name: "Speichern und weiter" }));
    expect(screen.getByDisplayValue("Test Gamma")).toBeInTheDocument();
    for (const select of screen.getAllByRole("combobox")) expect(select).toHaveAttribute("data-placeholder");
    fireEvent.click(screen.getByRole("button", { name: "Zurück" }));
    expect(screen.getByDisplayValue("Test Beta")).toBeInTheDocument();
    for (const select of screen.getAllByRole("combobox")) expect(select).not.toHaveAttribute("data-placeholder");
    expect(insert).not.toHaveBeenCalled();
  });
});