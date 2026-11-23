import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

const url = process.env["SECURITY_TEST_URL"];
const key = process.env["SECURITY_TEST_KEY"];
const activeToken = process.env["SECURITY_TEST_ACTIVE_TOKEN"];
const inactiveToken = process.env["SECURITY_TEST_INACTIVE_TOKEN"];
const configured = Boolean(url && key && activeToken && inactiveToken);

function client(token?: string) {
  if (!url || !key) throw new Error("Security integration test configuration is missing");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    ...(token ? { global: { headers: { Authorization: `Bearer ${token}` } } } : {}),
  });
}

describe.skipIf(!configured)("Shared data read access (live database)", () => {
  for (const table of ["option_lists", "organizations", "app_settings"] as const) {
    it(`${table}: anonymous and unapproved users cannot read internal data`, async () => {
      const inactive = client(inactiveToken);
      const identity = await inactive.auth.getUser(inactiveToken);
      expect(identity.error).toBeNull();
      expect(identity.data.user).not.toBeNull();
      const profile = await inactive.from("profiles").select("active").eq("id", identity.data.user?.id ?? "").single();
      expect(profile.error).toBeNull();
      expect(profile.data?.active).toBe(false);
      for (const reader of [client(), inactive]) {
        const query = reader.from(table).select("*");
        const result = await (table === "app_settings" ? query.neq("key", "branding") : query);
        expect(result.error).toBeNull();
        expect(result.data).toEqual([]);
      }
    });

    it(`${table}: approved users retain read access`, async () => {
      const reader = client(activeToken);
      const result = await reader.from(table).select("*");
      expect(result.error).toBeNull();
      expect(result.data?.length).toBeGreaterThan(0);
      if (table === "app_settings") {
        expect(result.data?.some((row) => row["key"] !== "branding")).toBe(true);
      }
    });
  }

  it("public settings access exposes branding only", async () => {
    const result = await client().from("app_settings").select("key");
    expect(result.error).toBeNull();
    expect(result.data).toEqual([{ key: "branding" }]);
  });
});