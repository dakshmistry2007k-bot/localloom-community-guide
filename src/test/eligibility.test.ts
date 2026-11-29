import { describe, expect, it } from "vitest";
import { combineClassification, policyRules, softenOnlineOnly, type ApplicationFacts } from "@/lib/eligibility";

const base: ApplicationFacts = { name: "Fergie Bakery", description: "Family bakery", employee_count: 6, locally_owned: true, affiliation: "none",
  ownership_structure: "family_owned", address: "1 Main St", service_area: null, website: null, social: null, registration_info: null, duplicate_of: null, category_id: null };

describe("small business eligibility rules", () => {
  it("independent local business with under 50 employees passes the rules", () => expect(policyRules(base).floor).toBe("ELIGIBLE"));
  it("self-employed (0 employees) passes", () => expect(policyRules({ ...base, employee_count: 0 }).floor).toBe("ELIGIBLE"));
  it("50–99 employees needs extra checks", () => expect(policyRules({ ...base, employee_count: 75 }).floor).toBe("NEEDS_REVIEW"));
  it("100–499 employees goes to admin", () => expect(policyRules({ ...base, employee_count: 250 }).floor).toBe("NEEDS_REVIEW"));
  it("500+ employees is normally ineligible", () => expect(policyRules({ ...base, employee_count: 500 }).floor).toBe("INELIGIBLE"));
  it("franchise goes to admin review, not rejection", () => expect(policyRules({ ...base, affiliation: "franchise" }).floor).toBe("NEEDS_REVIEW"));
  it("corporate chain is rejected", () => expect(policyRules({ ...base, affiliation: "chain", employee_count: 5 }).floor).toBe("INELIGIBLE"));
  it("unclear ownership goes to admin", () => expect(policyRules({ ...base, ownership_structure: "other" }).floor).toBe("NEEDS_REVIEW"));
  it("duplicate is flagged", () => expect(policyRules({ ...base, duplicate_of: "fergie-bakery" }).floor).toBe("NEEDS_REVIEW"));
  it("AI can never be more lenient than the rules", () => {
    expect(combineClassification("NEEDS_REVIEW", "ELIGIBLE")).toBe("NEEDS_REVIEW");
    expect(combineClassification("ELIGIBLE", "INELIGIBLE")).toBe("INELIGIBLE");
  });
  it("lack of online presence alone never rejects", () => {
    expect(softenOnlineOnly("INELIGIBLE", "ELIGIBLE", true)).toBe("NEEDS_REVIEW");
    expect(softenOnlineOnly("INELIGIBLE", "INELIGIBLE", true)).toBe("INELIGIBLE");
  });
});
