import { describe, expect, it } from "vitest";
import { createGraphicPdf } from "@/lib/export";

const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==";

describe("Einzelgrafik-PDF", () => {
  it.each([{ width: 936, height: 1052 }, { width: 1200, height: 800 }])("erzeugt eine einzelne Seite im Grafikformat $width × $height mit eingebettetem Bild", async (size) => {
    const pdf = await createGraphicPdf(png, size, "PKPI5");
    expect(pdf.getNumberOfPages()).toBe(1);
    expect(pdf.internal.pageSize.getWidth()).toBeCloseTo(size.width * 0.375);
    expect(pdf.internal.pageSize.getHeight()).toBeCloseTo(size.height * 0.375);
    expect(pdf.output()).toMatch(/^%PDF-/);
    expect(pdf.output()).toContain("/Subtype /Image");
    expect(pdf.output("blob").type).toBe("application/pdf");
  });
});