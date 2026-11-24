import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

const url = process.env["REGIONAL_TEST_URL"];
const key = process.env["REGIONAL_TEST_KEY"];
const token = process.env["REGIONAL_TEST_TOKEN"];

describe.skipIf(!url || !key || !token)("Regional KPI data descriptions", () => {
  it("stores the free-text data type on the KPI independently of annual values", async () => {
    if (!url || !key || !token) throw new Error("Missing regional KPI test configuration");
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const id = crypto.randomUUID();
    const original = await client.from("kpi_targets").select("data_label").eq("code", "RKPI1").single();
    expect(original.error).toBeNull();
    try {
      const changed = await client.from("kpi_targets").update({ data_label: "Anteil an Beschäftigung" }).eq("code", "RKPI1");
      expect(changed.error).toBeNull();
      const inserted = await client.from("regional_values").insert({ id, code: "RKPI1", year: 1901, value: 12.5 });
      expect(inserted.error).toBeNull();
      const stored = await client.from("kpi_targets").select("data_label").eq("code", "RKPI1").single();
      expect(stored.error).toBeNull();
      expect(stored.data).toEqual({ data_label: "Anteil an Beschäftigung" });
      expect((await client.from("regional_values").select("year,value").eq("id", id).single()).data).toEqual({ year: 1901, value: 12.5 });
      const cleared = await client.from("kpi_targets").update({ data_label: null }).eq("code", "RKPI1");
      expect(cleared.error).toBeNull();
      const withoutLabel = await client.from("kpi_targets").select("data_label").eq("code", "RKPI1").single();
      expect(withoutLabel.data).toEqual({ data_label: null });
    } finally {
      expect((await client.from("regional_values").delete().eq("id", id)).error).toBeNull();
      expect((await client.from("kpi_targets").update({ data_label: original.data?.data_label ?? null }).eq("code", "RKPI1")).error).toBeNull();
    }
  });
});