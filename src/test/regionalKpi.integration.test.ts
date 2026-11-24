import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

const url = process.env["REGIONAL_TEST_URL"];
const key = process.env["REGIONAL_TEST_KEY"];
const token = process.env["REGIONAL_TEST_TOKEN"];

describe.skipIf(!url || !key || !token)("Regional KPI data descriptions", () => {
  it("stores the free-text data type together with its year and numeric value", async () => {
    if (!url || !key || !token) throw new Error("Missing regional KPI test configuration");
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const id = crypto.randomUUID();
    try {
      const inserted = await client.from("regional_values").insert({ id, code: "RKPI1", year: 1901, value: 12.5, data_label: "Anteil an Beschäftigung" });
      expect(inserted.error).toBeNull();
      const stored = await client.from("regional_values").select("year,value,data_label").eq("id", id).single();
      expect(stored.error).toBeNull();
      expect(stored.data).toEqual({ year: 1901, value: 12.5, data_label: "Anteil an Beschäftigung" });
      const cleared = await client.from("regional_values").update({ data_label: null }).eq("id", id);
      expect(cleared.error).toBeNull();
      const withoutLabel = await client.from("regional_values").select("year,value,data_label").eq("id", id).single();
      expect(withoutLabel.data).toEqual({ year: 1901, value: 12.5, data_label: null });
    } finally {
      expect((await client.from("regional_values").delete().eq("id", id)).error).toBeNull();
    }
  });
});