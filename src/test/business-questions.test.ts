import { describe, expect, it } from "vitest";
import { answerSources, businessFacts, businessQuestionInput } from "@/lib/business-questions";
import type { BusinessData } from "@/lib/types";

const business: BusinessData = {
  id: "test-shop", name: "Test shop", category: "repairs", status: "active",
  description: "Repairs lawnmowers.", website: "https://test.example",
  claim: { status: "verified", owner_user_id: "private-id" },
  owner_content: { text: "Repairs by appointment.", edited_by: "private-id" },
  sources: [{ fields: ["description"], source: "Owner", as_of: "2026-11-28" }],
};
const facts = () => businessFacts(business, { state: "unknown", label: "Hours unknown" }, "2026-11-28T20:12:00Z", "America/Toronto");

describe("Business questions", () => {
  it("answers from the selected business's provided public information without internal owner IDs", () => {
    const value = facts();
    expect(value.find(f => f.field === "description")?.value).toBe("Repairs lawnmowers.");
    expect(value.find(f => f.field === "owner_content")?.value).toBe("Repairs by appointment.");
    expect(JSON.stringify(value)).not.toContain("private-id");
  });
  it("does not expose fictional website URLs as available sources", () => {
    expect(facts().find(f => f.field === "website")).toBeUndefined();
  });
  it("provides the same information regardless of owner verification", () => {
    expect(businessFacts({ ...business, claim: { status: "unclaimed" } }, { state: "unknown", label: "Hours unknown" }, "2026-11-28T20:12:00Z", "America/Toronto")).toEqual(facts());
  });
  it("only cites provided fields and source dates, never invented fields", () => {
    expect(answerSources(business, facts(), ["description", "description", "invented_price"])).toEqual([{ field: "description", label: "Description", source: "Owner", asOf: "2026-11-28" }]);
  });
  it("does not cite sources when the listing cannot answer the question", () => {
    expect(answerSources(business, facts(), [])).toEqual([]);
  });
  it("rejects empty questions and accepts a customer's typed question", () => {
    expect(businessQuestionInput.safeParse({ id: "test-shop", question: " " }).success).toBe(false);
    expect(businessQuestionInput.parse({ id: "test-shop", question: " What do they repair? " }).question).toBe("What do they repair?");
  });
});