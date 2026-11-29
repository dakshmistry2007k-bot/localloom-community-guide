# Locally — judge walkthrough

Use the live deployed site for the official walkthrough. These steps are also useful for local testing once the configured Supabase project and Fergie seed data are available.

## 1. Visitor journey — no account

1. Open the homepage and use the search bar or a category chip.
2. Open a business page from the directory.
3. Check its open/closed/unknown status, hours, contact options, listing sources and freshness notes.
4. Ask a question in **Questions about this business**. Confirm the answer names the facts it used and says when the listing does not contain an answer.
5. Open **Events & news** and read a news summary.
6. Open **Community** and follow a post's shareable detail link.

This verifies that directory, events/news and public community information do not require an account.

## 2. Demo resident journey

1. Open **Sign in** and select **Demo resident**.
2. Open **Community → New post** and submit a town update.
3. Visit **My account** to see the post's moderation status.
4. From a business page, try a claim or report/correction flow where the actions are available.
5. Open **Add your business**, submit a clearly independent Fergie business test application, and confirm it appears in **My business applications**.

Use obviously labelled demo/test details only. The demo town and seed people are fictional.

## 3. Demo business-owner journey

1. Open **Sign in** and select **Demo business owner**.
2. The demo account is linked to the seeded **Bannock Bakehouse** business.
3. Open the business page and use the owner controls to suggest or make an allowed update.
4. Confirm the verified owner's edit follows the direct-publish rule for that business.
5. Ask a business question and inspect the source notes.

The public listing should not reveal the owner's personal account name; it only says that an authorized representative has been verified.

## 4. Demo administrator journey

1. Open **Sign in** and select **Demo admin**.
2. Open **Review queue**.
3. Review each queue tab: business applications, board posts, replies, claims/edits/reports and history.
4. Open an application and inspect the AI classification, criterion-by-criterion notes, rule flags, missing information and recommended next action.
5. Make a human decision. Use a recorded reason when rejecting or overriding the AI's recommendation.
6. Confirm the application/review history updates and the applicant can see status changes.

The AI is advisory. Fixed policy rules cannot be overridden by an AI recommendation that is more lenient, and final approval remains with a human administrator.

## 5. Before recording the demo

- Confirm all three one-click demo logins work on the deployed environment.
- Confirm the seed data is loaded and the Bannock Bakehouse owner account is linked/verified.
- Test one resident post moving through moderation and one business-owner edit.
- Test one business application using an independent business and one that should be flagged for review (for example a franchise or 50+ employee business).
- Test the AI Q&A and AI assessment with the configured Lovable AI Gateway secret.
- Open the browser console and server logs; resolve errors before recording.
- Run `python data/check_data.py` and keep its output with the submission.
- Do not show real personal data or production secrets in the recording.

## Important honesty note

The source code includes these flows, but only a test against the team's connected Supabase/Lovable environment can confirm the demo accounts, live data, storage and AI credentials are working together. Do not describe an integration as live until the team has tested it on the deployed site.
