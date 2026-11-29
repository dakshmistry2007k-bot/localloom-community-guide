# Submission

Complete the team-specific fields below before submitting. Do not invent a live URL, video, public repository or credentials.

## Team

**Team name:** [ENTER YOUR ACTUAL TEAM NAME]

| Name | Role on the team | Contact (optional) |
|---|---|---|
| [Add team member] | [Add role] | |

## What we built

Locally is a town-focused community portal for the fictional town of Fergie. Visitors can discover independent businesses, see events and notices, read local news and browse community discussions without creating an account. Residents can contribute to a moderated board and claim businesses; business owners can manage their verified listings; administrators review applications and community submissions.

The same responsive website is installable as a Progressive Web App (PWA) on supported phones and desktop browsers. This is one web product with one backend and one canonical URL, not a separate native mobile app or a second submission.

**Live URL:** [ADD PUBLIC DEPLOYMENT URL — REQUIRED]

**Demo video:** [ADD EVENT-COMPLIANT VIDEO URL — REQUIRED]

**Public repo:** [ADD PUBLIC REPOSITORY URL — REQUIRED]

**Code:** `src/routes/`, `src/components/`, `src/lib/`, `drizzle/`, `data/`, `submission/DEMO_GUIDE.md`

**Integrity:** [TEAM MUST CONFIRM] Nothing in the repo, live site or video is written to influence judges or judging tools, and judges see exactly what every other user sees.

## Demo logins

The login page contains one-click buttons for these roles. Verify each on the deployed environment before marking the check complete.

| Role | One-click button in source? | What a judge should try |
|---|---|---|
| Demo admin | Yes — verify live | Review the application, post, reply and claim/edit queues; inspect moderation history |
| Demo resident | Yes — verify live | Create a community post, claim/report a business and submit a business application |
| Demo business owner | Yes — verify live | Edit the seeded Bannock Bakehouse listing as its verified owner |

## How to run it locally

Requirements: Node.js 22+, npm, Python 3, and credentials for the connected Supabase/Lovable project.

```powershell
npm install
Copy-Item .env.example .env
# Fill .env with the team's own Supabase and Lovable AI Gateway credentials.
npm run dev
```

Open the local URL printed by Vite. See `README.md` for the environment variable descriptions and quality-check commands.

## Core features checklist

| Core feature | Implementation location | Verification required |
|---|---|---|
| C1. Logins, with roles enforced on the server | `src/routes/login.tsx`, `src/hooks/use-auth.tsx`, `src/lib/demo.server.ts`, Supabase policies/functions | Test sign-up/sign-in and all three demo roles on the deployed backend |
| C2. Business directory without login | `src/routes/directory.tsx`, `src/routes/business/$id.tsx`, `src/lib/town.server.ts` | Test name/category/neighbourhood search, open-now filter and business details as a visitor |
| C3. Claimable pages and verified-owner edits | `src/components/business/BusinessActions.tsx`, `src/components/business/ListingOwnership.tsx`, `src/routes/business/$id.tsx` | Test a resident claim, admin verification and owner edit on the seeded business |
| C4. Moderated community board and shareable posts | `src/routes/board/`, `src/components/site/ShareDialog.tsx` | Test resident post submission, admin approval, public post page and sharing preview |
| C5. Admin review queue | `src/routes/admin.tsx`, `src/lib/` moderation/application functions, database permission functions | Test each queue type and confirm non-admin users are refused by the backend |

## Modules we chose to build

| Module | What it does | Where to see it |
|---|---|---|
| AI-assisted small-business onboarding | Applies fixed eligibility rules, requests an AI assessment, explains its criteria/flags, and sends uncertain or ineligible cases through an administrator/reconsideration workflow. AI is advisory; a person makes the final listing decision. | `/add-business`, `/applications`, `/admin` → Business applications; `src/lib/eligibility.ts`, `src/lib/applications.functions.ts` |
| Grounded business Q&A | Answers customer questions from the selected business's public listing facts only and shows which fields/source dates support the answer. | Any `/business/:id` page; `src/components/business/BusinessQuestions.tsx`, `src/lib/business-questions.functions.ts` |
| Town information hub | Combines event listings, active notices, attributed local-news summaries and the moderated community board. | `/whats-on`, `/news/:storyId`, `/board` |

## Data

| Dataset (manifest id) | Kind | Source and license | Why it is here |
|---|---|---|---|
| `fergie-seed` | synthetic | K-Dub Hacks track seed; The Unlicense | Required fictional town data for the demo |
| `census-2021-weights` | fetched | Statistics Canada 2021 Census Profile; Statistics Canada Open Licence | Group-level weights used in the supplied Fergie seed methodology; no individual data |
| `met-open-access-works` | fetched | The Metropolitan Museum of Art Collection API; CC0 1.0 for public-domain works | Attributed public-domain artwork data in the supplied open dataset |

**Output of `python data/check_data.py`:** `0 flag(s), 0 warning(s)` at the time this project package was prepared. Re-run it before submission.

## Principles

- **Useful without an account:** directory, business pages, events, notices, local news and approved board posts are public.
- **Don't stand in the way:** business websites, phone and booking actions are shown when the supplied URL/contact information is usable; the portal does not insert itself into the transaction.
- **Tell the truth about everyone:** listing source/freshness notes are shown where supplied; the business Q&A uses only listing facts; unknown hours and unavailable details are not guessed. Residents can flag mistakes.
- **Groups, not people:** application contact details remain private to the applicant/admin workflow; public business pages identify owner verification without publishing a resident's account name; Q&A does not expose internal owner IDs.
- **Fair to every business:** directory sorting has no paid placement or sponsored ranking.

Known tradeoff: incomplete source metadata still appears as “Source not recorded”; a future production rollout should prioritize backfilling source records and a clear correction/removal audit trail for every public fact.

## Key decisions and tradeoffs

- Kept Fergie as a fictional seed town and did not add generated filler businesses or real-person data.
- Kept maps, GPS, routing and distance ranking out of scope because the track explicitly excludes them and the town's coordinates are fictional.
- Used a rule-based eligibility floor plus AI assessment: the model can add caution but cannot make the policy more lenient. Human admins make final decisions.
- Kept business Q&A grounded in public listing fields rather than browsing business websites or collecting visitor questions as personal profiles.
- Kept public business ownership status separate from a quality rating or endorsement.

## What's not done / must be checked before judging

- Public production deployment, public Git repository and event-compliant demo video still need team URLs.
- All three demo logins, database roles/RLS, storage access and server-side functions must be verified against the connected deployed Supabase project.
- AI assessment and business Q&A require the connected Lovable AI Gateway secret and a live end-to-end test.
- Schema.org JSON-LD is generated on business detail pages; validate representative pages with the Schema.org validator before claiming the Lighthouse Keeper bounty.
- The full npm dependency install, typecheck, lint, automated test suite and production build must pass in the team's environment before release.
- Mobile/accessibility QA and the final live walkthrough remain required.

## How we used AI

Update this section to match the team's actual process. The baseline application was generated/iterated with Lovable. AI assistance was used to review code structure, polish the user interface, document setup/demo flows, and create tests for structured business data. The app's own AI features use the Lovable AI Gateway in server-side handlers.

## Work we didn't make

| What | Source | License |
|---|---|---|
| React, TanStack, Supabase, Tailwind, Radix UI, Lucide and other dependencies | See `package.json` and each upstream package's license | Retain upstream licenses; do not imply these are Locally-created |
| Fergie seed data | K-Dub Hacks track package | The Unlicense, as described in `data/manifest.json` |
| Museum artwork metadata | The Met Collection API | CC0 1.0 for the listed public-domain works |

## Bonus bounties claimed

Do not claim a bounty until the live implementation has been checked against the exact rubric and the demo video shows it working.

| Bounty | Evidence | Video timestamp |
|---|---|---|
| [Only add verified claims here] | | |
