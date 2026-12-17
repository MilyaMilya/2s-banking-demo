# Demo walkthrough with Noura

Open [http://127.0.0.1:8765/](http://127.0.0.1:8765/) in Chrome with the committed fixtures, the default demo date and [chat set up](agent-integration.md). If you've rehearsed before, use **Profile → Reset my demo data** for each profile to clear old plans and offers.

> [!WARNING]
> Until the agent uses NOUR's data ([TODO steps 1–3](TODO.md)), its answers about balances and transactions come from Northwind's sample accounts and won't match the app. Budget and goal chats use NOUR's figures from the draft.

Open with “This is Noura, the NOUR AI banking assistant. We’ll ask a spending question, review a recurring charge, get a budget suggestion, and look at a product suggestion.”

| Show | What to point out |
| --- | --- |
| Choose **Emiliia → Continue**. On Home, point out the available balance and accounts, then select **Ask Noura**. Ask **How much did I spend last month?** | Once the agent uses NOUR's data, Noura answers **AED 19,815.43** for November 2026. Compare it with last month's spending on Home. |
| Go to **Home → See all insights**. On **Recurring entertainment payments**, select **Review payments**. | The card’s amount comes from completed recurring purchases in the linked period. |
| Go to **Plan → Add budget**. Choose **Food & dining**, enter **1000**, and save. Select **Open budget in chat**, edit the draft, and send it. | Plan and the draft show **AED 1,281.83** spent and **AED 281.83** over budget. **Show suggested budget** uses completed months and suggests **AED 3,429.40**. |
| In Plan, add a **Weekend trip** goal with a target of **6000**, a saved amount of **1200**, and a target date of **15 June 2027**. Select **Ask Noura about this goal** and send the draft. | Noura explains the remaining amount and estimated contribution. Goal progress is simulated. |
| Open **Home → See all insights** and find **NOUR Reserve** inside a spending card. Open **View product**. | The illustrative offer follows eligibility rules. The catalogue is also available under Profile. |
| Sign out and choose **Oleg → Continue**. Compare Home and Spending insights, then ask **How much did I spend last month?** | Home shows **AED 27,519.60** for November 2026. Once the agent uses NOUR's data, Noura gives the same figure. The widget shows only Oleg's chats. |

## Optional follow-ups

- Reset Emiliia’s demo data if the offer was already dismissed or the daily cap was reached. For a sensitive profile scenario, start with `DEMO_SENSITIVE_CUSTOMERS=oleg npm run dev` and show that Oleg’s product offers are suppressed.

## Rehearse a chat failure

In Chrome DevTools, block `*/api/secondstack/client-token` and open **Ask Noura**. Check that an error with **Retry** appears. Open Activity to confirm the banking screens still work. Unblock the URL, return to chat and select **Retry**.
