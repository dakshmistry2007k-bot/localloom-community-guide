import { describe, expect, it } from "vitest";
import { usableUrl } from "@/lib/format";

describe("usableUrl", () => {
  it("keeps a real website", () => {
    expect(usableUrl("https://bannockbakehouse.ca")).toBe("https://bannockbakehouse.ca/");
  });
  it("treats placeholder .example sites as no website", () => {
    expect(usableUrl("https://bannock-bakehouse.example")).toBeNull();
  });
  it("treats a missing website as no website", () => {
    expect(usableUrl(null)).toBeNull();
    expect(usableUrl("")).toBeNull();
  });
  it("rejects non-web links", () => {
    expect(usableUrl("javascript:alert(1)")).toBeNull();
  });
});
