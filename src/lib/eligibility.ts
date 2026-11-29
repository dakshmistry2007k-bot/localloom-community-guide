import { z } from "zod";

export type Classification = "ELIGIBLE" | "NEEDS_REVIEW" | "INELIGIBLE";
const RANK: Record<Classification, number> = { ELIGIBLE: 0, NEEDS_REVIEW: 1, INELIGIBLE: 2 };

export type ApplicationFacts = {
  name: string; description: string; employee_count: number; locally_owned: boolean;
  affiliation: "none" | "franchise" | "chain" | string; ownership_structure: string;
  address: string | null; service_area: string | null; website: string | null; social: string | null;
  registration_info: string | null; duplicate_of: string | null; category_id: string | null;
};

export const OWNERSHIP_LABELS: Record<string, string> = {
  sole_proprietorship: "Sole proprietorship / self-employed", partnership: "Partnership", family_owned: "Family-owned",
  local_corporation: "Locally owned corporation", franchise: "Franchise (locally owned)", corporate_chain: "Corporate-owned chain location", other: "Other",
};

/** Fixed policy rules from Locally's Small Business Eligibility Policy. The AI can never be more lenient than these. */
export function policyRules(a: ApplicationFacts): { floor: Classification; flags: string[] } {
  const flags: string[] = [];
  let floor: Classification = "ELIGIBLE";
  const raise = (c: Classification, flag: string) => { flags.push(flag); if (RANK[c] > RANK[floor]) floor = c; };
  const n = a.employee_count;
  if (n >= 500) raise("INELIGIBLE", "500 or more employees across the whole business (normally ineligible)");
  else if (n >= 100) raise("NEEDS_REVIEW", "100–499 employees: admin review required");
  else if (n >= 50) raise("NEEDS_REVIEW", "50–99 employees: additional eligibility checks");
  if (a.affiliation === "chain" || a.ownership_structure === "corporate_chain") raise("INELIGIBLE", "Corporate-owned chain location");
  else if (a.affiliation === "franchise" || a.ownership_structure === "franchise") raise("NEEDS_REVIEW", "Franchise: admin review required");
  if (!a.locally_owned) raise("NEEDS_REVIEW", "Applicant says the business is not locally owned");
  if (a.ownership_structure === "other") raise("NEEDS_REVIEW", "Unclear ownership structure");
  if (a.duplicate_of) raise("NEEDS_REVIEW", `Possible duplicate of existing listing or application (${a.duplicate_of})`);
  return { floor, flags };
}

/** The final result is always the more cautious of the policy rules and the AI. */
export function combineClassification(rule: Classification, ai: Classification): Classification {
  return RANK[ai] > RANK[rule] ? ai : rule;
}

/** Missing online presence alone must never make a business ineligible. */
export function softenOnlineOnly(ai: Classification, ruleFloor: Classification, reasonsOnlyOnline: boolean): Classification {
  return ai === "INELIGIBLE" && ruleFloor !== "INELIGIBLE" && reasonsOnlyOnline ? "NEEDS_REVIEW" : ai;
}

const criterion = z.object({ result: z.enum(["pass", "concern", "fail", "unknown"]), note: z.string().max(600) });
export const aiAssessmentSchema = z.object({
  classification: z.enum(["ELIGIBLE", "NEEDS_REVIEW", "INELIGIBLE"]),
  criteria: z.object({
    ownership: criterion, size: criterion, local_connection: criterion, legitimacy: criterion,
    independence: criterion, duplicates: criterion, completeness: criterion,
  }),
  explanation: z.string().max(2000),
  missing_information: z.array(z.string().max(300)).max(10),
  risk_flags: z.array(z.string().max(300)).max(10),
  recommended_next_action: z.string().max(500),
  rejection_based_only_on_missing_online_presence: z.boolean(),
});
export type AiAssessment = z.infer<typeof aiAssessmentSchema>;

export const CRITERIA_LABELS: Record<keyof AiAssessment["criteria"], string> = {
  ownership: "Local ownership", size: "Business size", local_connection: "Local community connection", legitimacy: "Legitimate operations",
  independence: "Independent identity (franchise/chain)", duplicates: "Duplicate listings", completeness: "Missing or inconsistent info",
};

export const APPLICATION_STATUS: Record<string, string> = {
  ai_assessment: "AI assessment", pending_owner_verification: "Pending owner verification", pending_review: "Pending administrative review",
  needs_info: "Awaiting additional information", ai_ineligible: "Did not meet requirements (you can ask for reconsideration)",
  approved: "Approved and published", rejected: "Rejected",
};
