import { describe, expect, it } from "vitest";
import { businessStructuredData, serializeStructuredData } from "@/lib/structured-data";
import type { BusinessData } from "@/lib/types";

const business: BusinessData = {
  id: "test-bakery",
  name: "Test Bakery",
  category: "food-drink",
  status: "active",
  description: "A neighbourhood bakery.",
  website: "https://testbakery.example",
  phone: "555-0100",
  address: { street: "12 Main Street", town: "Fergie", province: "Ontario" },
  hours: { mon: [["08:00", "17:00"]], tue: [] },
  price_level: "$$",
};

describe("business structured data", () => {
  it("uses only listing facts and emits local business hours", () => {
    const data = businessStructuredData(business, { name: "Fergie", province: "Ontario" });
    expect(data["@type"]).toBe("LocalBusiness");
    expect(data.name).toBe("Test Bakery");
    expect(data.address).toMatchObject({ streetAddress: "12 Main Street", addressLocality: "Fergie", addressRegion: "Ontario" });
    expect(data.openingHoursSpecification).toEqual([
      { "@type": "OpeningHoursSpecification", dayOfWeek: "https://schema.org/Monday", opensAt: "08:00", closesAt: "17:00" },
    ]);
  });

  it("omits placeholder websites and unknown facts instead of inventing values", () => {
    const data = businessStructuredData(business, { name: "Fergie" });
    expect("url" in data).toBe(false);
    expect("aggregateRating" in data).toBe(false);
    expect("geo" in data).toBe(false);
  });

  it("escapes HTML-significant characters before script embedding", () => {
    expect(serializeStructuredData({ name: "</script><script>alert(1)</script>" })).not.toContain("</script>");
  });
});
