# Submission

<div align="center">

## 📍 Locally

**Discover Local, Wherever You Go.**

K-Dub Hacks 2026 · Track 4: Smalltown Bigportal

[**Live site**](https://localloom-community-guide.lovable.app/) · [**Demo video**](https://youtu.be/zdg2AKUqcGo) · [**Source code**](https://github.com/dakshmistry2007k-bot/localloom-community-guide)

</div>

---

## Team

**Team name:** Team Locally

| Name | Role on the team | Contact (optional) |
|---|---|---|
| Mayank Saini | Team Lead | 647-807-6813 |
| Daksh Mistry | Team Lead | |

---

## What we built

**Locally is a digital front door for small towns.** It brings independent businesses, events, notices, local news and neighbourhood discussions together in one place, built around the fictional town of **Fergie**. Mayank Saini and Daksh Mistry made it as Team Locally. Each signed-in role can be tried through the demo accounts on the sign-in page.

| Who | What they can do |
|---|---|
| 👀 **Visitors** | Discover businesses and see what's happening, with no account |
| 🏘️ **Residents** | Join community discussions, claim listings and report inaccurate information |
| 🏪 **Business owners** | Manage their verified listings |
| 🛡️ **Administrators** | Review business applications, verify ownership and moderate the community |

**Live URL:** https://localloom-community-guide.lovable.app/

**Demo video:** https://youtu.be/zdg2AKUqcGo

**Public repo:** https://github.com/dakshmistry2007k-bot/localloom-community-guide

**Code:** [`src/routes/`](../src/routes) · [`src/components/`](../src/components) · [`src/lib/`](../src/lib) · [`drizzle/`](../drizzle) · [`data/`](../data)

**Integrity:** Confirmed. The project, repository, deployed website and demonstration represent the work being submitted. We have not intentionally included hidden judge-facing instructions, misleading demonstrations or features designed to manipulate judging systems. Limitations are disclosed below.

---

## Demo logins

One-click buttons are on the [sign-in page](https://localloom-community-guide.lovable.app/login). Visitors need no login.

| Role | One-click button on the login page? | What a judge should try |
|---|---|---|
| **Demo admin** | ✅ Yes | Open the review queue: business applications, board posts, replies, claims, edits, reports and history |
| **Demo resident** | ✅ Yes | Submit a community post, claim a business, report inaccurate information |
| **Demo business owner** | ✅ Yes | Manage [Bannock Bakehouse](https://localloom-community-guide.lovable.app/business/bannock-bakehouse), the account's verified listing |

---

## How to run it locally

**Requirements:** Node.js 22+, npm, Python 3, and Supabase and Lovable AI Gateway credentials.

```bash
git clone https://github.com/dakshmistry2007k-bot/localloom-community-guide.git
cd localloom-community-guide
npm install
# create a .env file with your own Supabase and Lovable AI Gateway credentials
npm run dev
```

Open the local URL printed by Vite. Other commands: `npm run build`, `npm run lint`, `npm test`.

---

## Core features checklist

| Core feature | Done? | Where to see it |
|---|---|---|
| **C1.** Logins, with roles enforced on the server | ✅ Built | [`/login`](https://localloom-community-guide.lovable.app/login) · [`login.tsx`](../src/routes/login.tsx) · [`use-auth.tsx`](../src/hooks/use-auth.tsx) · [`demo.server.ts`](../src/lib/demo.server.ts) · Supabase policies and server-side functions |
| **C2.** Business directory, useful without logging in | ✅ Built | [`/directory`](https://localloom-community-guide.lovable.app/directory): search, categories, neighbourhoods, open now, hours and contact details · [`directory.tsx`](../src/routes/directory.tsx) · [`$id.tsx`](../src/routes/business/$id.tsx) · [`town.server.ts`](../src/lib/town.server.ts) |
| **C3.** Claimable pages that verified owners can edit | ✅ Built | Any business page · [`BusinessActions.tsx`](../src/components/business/BusinessActions.tsx) · [`ListingOwnership.tsx`](../src/components/business/ListingOwnership.tsx) |
| **C4.** Community board, with shareable posts | ✅ Built | [`/board`](https://localloom-community-guide.lovable.app/board): moderated before publishing · [`board/`](../src/routes/board) · [`ShareDialog.tsx`](../src/components/site/ShareDialog.tsx) |
| **C5.** Admin review queue | ✅ Built | `/admin` · [`admin.tsx`](../src/routes/admin.tsx) · moderation and application functions in [`src/lib/`](../src/lib) |

---

## Modules we chose to build

| Module | What it does | Where to see it |
|---|---|---|
| 🤖 **AI-assisted small-business onboarding** | Combines fixed eligibility rules (size, local ownership, corporate affiliation) with an AI assessment. Uncertain cases go to a person. AI advises; an administrator decides. | `/add-business`, `/applications`, `/admin` · [`eligibility.ts`](../src/lib/eligibility.ts) · [`applications.functions.ts`](../src/lib/applications.functions.ts) |
| 💬 **Grounded business Q&A chatbot** | Answers questions using the information on that business's public listing, designed not to invent facts and to show what supports each answer. | Any business page · [`BusinessQuestions.tsx`](../src/components/business/BusinessQuestions.tsx) · [`business-questions.functions.ts`](../src/lib/business-questions.functions.ts) |
| 🗞️ **Town information hub** | One place for events, notices, local news and community discussion. | `/whats-on`, `/news/:storyId`, `/board` |

---

## Data

The demo runs on fictional seed data. Fictional businesses are never presented as real ones. Sources and licences are recorded in [`data/manifest.json`](../data/manifest.json).

| Dataset (manifest id) | Kind | Source and license | Why we needed it |
|---|---|---|---|
| `fergie-seed` | Synthetic | K-Dub Hacks track seed data, The Unlicense | Required: fictional town businesses and community information |
| `census-2021-weights` | Fetched | Statistics Canada, 2021 Census Profile, Statistics Canada Open Licence | Group-level weights used in the supplied seed methodology; no individual data |
| `met-open-access-works` | Fetched | The Metropolitan Museum of Art Collection API, CC0 1.0 (public-domain works) | Attributed public-domain artwork |

**Output of `python data/check_data.py`:** `0 flag(s), 0 warning(s)` (recorded when the project package was prepared)

---

## Principles

| Principle | How Locally honours it |
|---|---|
| **Useful without an account** | Businesses and public town information are open to everyone |
| **Don't stand in the way** | People contact businesses directly using their available details |
| **Tell the truth** | Listings use available data with source notes; unknown details are not invented; users can report errors |
| **Protect personal information** | Private application and account information is meant to stay within user and administrator workflows |
| **Fair to local businesses** | No paid placement or sponsored rankings |

**Where it could still cause harm**

- An AI assessment could misjudge a real local business, so a person makes the final decision.
- A false ownership claim could hand someone a listing, so claims go to administrator review.
- Moderation protects residents but can delay urgent posts.
- Verified owners' edits are designed to publish immediately, so a mistake can go live without a second look.
- Listing information can go out of date, so residents should confirm important details with the business.

---

## Key decisions and tradeoffs

| Decision | Why |
|---|---|
| A fictional town, Fergie | Demonstrates the platform without presenting invented businesses as real |
| No maps, GPS, routing or distance ranking | Out of scope for the track |
| Fixed rules plus AI assessment | AI cannot make the eligibility policy more lenient |
| Responsive website | One platform for desktop and mobile browsers |

---

## What's not done

- **AI automation of admin review:** AI assesses business applications to assist administrators, but it does not run the admin queue. People review posts, replies, claims and reports, and make the final decisions.
- **End-to-end testing:** public pages, the three demo logins and the admin-page block for visitors and residents were checked on the live site (Nov. 29). Submissions, approvals, owner edits, AI answers, server-side refusals and the production build still need testing.

---

## How we used AI

| Where | How AI was used |
|---|---|
| **Interface** | Lovable and ChatGPT helped build and refine it |
| **Chatbot** | Business Q&A runs on the Lovable AI Gateway |
| **Business applications** | The Lovable AI Gateway assesses applications; people decide |
| **Development support** | Lovable and ChatGPT assisted with initial app development, code review, troubleshooting, documentation and demo preparation |

**Where we kept control:** AI cannot loosen the eligibility rules or give final approval. We reviewed and refined the generated work, and we are responsible for what is submitted.

---

## Work we didn't make

| What | Source | License |
|---|---|---|
| Open-source libraries (React, TanStack, Supabase client, Tailwind, Radix UI, Lucide and others) | [`package.json`](../package.json) | Each package's own license |
| Integrated AI model that helps automate user requests | Lovable AI Gateway | Commercial service terms |

---

## Bonus bounties claimed

| Bounty | Evidence |
|---|---|
| 🗼 **The Lighthouse Keeper** | **Machine-readable business pages.** Pages carry Schema.org `LocalBusiness` JSON-LD built from listing facts: what the business does, its address and opening hours. Try [Bannock Bakehouse](https://localloom-community-guide.lovable.app/business/bannock-bakehouse) in [validator.schema.org](https://validator.schema.org/). Code: [`structured-data.ts`](../src/lib/structured-data.ts), [`$id.tsx`](../src/routes/business/$id.tsx) |
| 🎭 **The Town Square Stage** | **A shared space for community voices.** Residents publish through a moderated [community board](https://localloom-community-guide.lovable.app/board). Each post is credited to its author and has its own shareable page, like [this one](https://localloom-community-guide.lovable.app/board/post_198). *Scope: sharing and credit; selling and earnings tracking are not included.* Code: [`board/`](../src/routes/board), [`ShareDialog.tsx`](../src/components/site/ShareDialog.tsx) |
| 🏚️ **The Empty Storefront** | **Demand signals from residents.** The [Looking for filter](https://localloom-community-guide.lovable.app/board?kind=looking_for) gathers requests in one view, so an entrepreneur or BIA can spot recurring ones, such as bike repair and swim lessons in the synthetic seed posts. *Scope: a person reviews the requests; there is no automated check against local business listings.* Code: [`board/index.tsx`](../src/routes/board/index.tsx), [`board_posts.json`](../data/seed/board_posts.json) |
