# Demo walkthrough with Noura

Open [http://localhost:5173/](http://localhost:5173/) in Chrome with the committed fixtures, default demo date, and mock mode. If you've rehearsed before, use **Profile → Reset my demo data** for each profile to clear old plans, offers, and conversations.

Open with “This is Noura, the NOUR AI banking assistant. We’ll ask a spending question, review a recurring charge, get a budget suggestion, and see what happens when we turn off marketing consent.”

This demo uses deterministic mock responses over HTTP with synthetic financial data. Chat supports the single suggested question. Use that prompt for the live walkthrough.

| Show | What to point out |
| --- | --- |
| Choose **Emiliia → Continue**. On Home, point out the available balance and accounts, then select **Ask Noura**. Choose **How much did I spend last month?** | Noura answers **AED 19,815.43** for November 2026. Select **View transactions** and compare the total. The answer links to the ledger it comes from. |
| Go to **Home → See all insights**. On **Recurring entertainment payments**, select **Review payments**. Use the browser’s Back button and choose **Ask Noura** on that insight. | Noura highlights recurring charges without a question and links to the relevant December transactions. Chat shows **Opened from insight**. The entry point passes context and the mock still supports the same spending question. |
| Go to **Plan → Add budget**. Choose **Food & dining**, enter **1000**, and save. Select **Ask Noura for a suggested budget**. | The card shows **AED 1,281.83** spent and **AED 281.83** over budget. Noura suggests **AED 3,429.40** based on completed months and recommends reviewing the largest purchases. Open **Past months** to show the history. |
| In Plan, add a **Weekend trip** goal with a target of **6000**, a saved amount of **1200**, and a target date of **15 June 2027**. | Show the estimated monthly savings and projected completion date. Goal progress is simulated. |
| Open **Profile → View insights** and find **NOUR Reserve**, marked **Suggested by Noura**. Open **View product**, then turn off **Marketing consent** in Profile and reopen Insights. | The illustrative offer disappears when consent is off. Spending insights and the product catalogue remain available. |
| Sign out and choose **Oleg → Continue**. Compare Home and AI insights, then ask **How much did I spend last month?** | Oleg’s answer is **AED 27,519.60** for November 2026 and links to his transactions. Chat **History** shows only conversations saved for Oleg. |

## Optional follow-ups

- In chat, mark a reply **Helpful**, open **History**, and reopen the conversation to show the saved rating.
- Reset Emiliia’s demo data if the offer was already dismissed or the daily cap was reached. For a sensitive profile scenario, start with `DEMO_SENSITIVE_CUSTOMERS=oleg npm run dev` and show that Oleg’s product offers are suppressed.

## Rehearse a timeout

With a local stand-in for the agent service that delays `POST /chat`, start the app in remote mode with a timeout shorter than the delay. Ask the suggested question and wait for **Retry**. Open Activity to confirm the ledger still works. Bring the stand-in back to normal speed and resend the question. See the [integration guide](agent-integration.md) for the endpoint and reply formats.
