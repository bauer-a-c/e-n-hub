import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), deleteUser: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validate: (input: any) => any = (input) => input;
    const builder = {
      middleware: () => builder,
      inputValidator: (fn: typeof validate) => { validate = fn; return builder; },
      handler: (fn: (args: any) => any) => (args: any) => fn({ ...args, data: validate(args.data) }),
    };
    return builder;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { auth: { admin: { deleteUser: mocks.deleteUser } } } }));
import { deleteHubUser } from "@/lib/admin.functions";

const target = "11111111-1111-4111-8111-111111111111";
// Test harness supplies the context normally established by authentication middleware.
const call = deleteHubUser as unknown as (args: { data: { user_id: string; confirmation: string }; context: { userId: string; supabase: { rpc: typeof mocks.rpc } } }) => Promise<{ ok: boolean }>;
function remove(userId = "22222222-2222-4222-8222-222222222222", confirmation = "LÖSCHEN") {
  return call({ data: { user_id: target, confirmation }, context: { userId, supabase: { rpc: mocks.rpc } } });
}
beforeEach(() => { vi.clearAllMocks(); mocks.rpc.mockResolvedValue({ data: true }); mocks.deleteUser.mockResolvedValue({ error: null }); });

describe("permanent user deletion", () => {
  it("requires the projectlead role before hard-deleting an account", async () => {
    await expect(remove()).resolves.toEqual({ ok: true });
    expect(mocks.rpc).toHaveBeenCalledWith("has_role", { _user_id: "22222222-2222-4222-8222-222222222222", _role: "lead_admin" });
    expect(mocks.deleteUser).toHaveBeenCalledWith(target, false);
  });
  it("rejects non-lead users", async () => {
    mocks.rpc.mockResolvedValue({ data: false });
    await expect(remove()).rejects.toThrow("Nur der Projektlead");
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });
  it("rejects deletion of the caller's own account", async () => {
    await expect(remove(target)).rejects.toThrow("eigene Benutzerkonto");
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });
  it("requires explicit confirmation", () => {
    expect(() => remove(undefined, "")).toThrow("LÖSCHEN");
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });
  it("does not report success when account deletion fails", async () => {
    mocks.deleteUser.mockResolvedValue({ error: { message: "private provider detail" } });
    await expect(remove()).rejects.toThrow("konnte nicht gelöscht werden");
  });
});