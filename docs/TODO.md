# TODO: finish the SecondStack widget

This is the work left to deliver [SECONDSTACK_WIDGET_SPEC.md](SECONDSTACK_WIDGET_SPEC.md): one SecondStack agent that answers NOUR customers in chat and privately produces insights and product suggestions, using the same data as the app.

Today the widget works, but it answers from Northwind's sample accounts. Insights and offers come from NOUR's deterministic rules.

> [!WARNING]
> **The app and the agent must show the same data. They don't yet.** The app reads [data/](../data/). The agent reads different sample accounts from the Northwind server.
>
> **Decision: keep the same copy of the data in two places.** The app keeps reading `data/`. The agent's bank server gets a copy of the same files. The agent doesn't call the NOUR app.
>
> - `data/` is the original. Never edit the copy by hand, and redeploy it whenever `data/` changes.
> - Changes made in the app stay in the app. The agent won't see edited categories, so totals by category can differ after an edit. Budget and goal figures reach the agent in the chat draft.

| Step | Status |
| --- | --- |
| [1. Put NOUR's data on the agent's bank server](#1-put-nours-data-on-the-agents-bank-server) | To do, start here |
| [2. Connect the NOUR agent to the bank server](#2-connect-the-nour-agent-to-the-bank-server) | Agent ready, connect after step 1 |
| [3. Switch chat from Northwind to NOUR](#3-switch-chat-from-northwind-to-nour) | Partly done |
| [4. Tune the prompts](#4-tune-the-prompts) | To do, after step 3 |
| [5. Generate insights privately](#5-generate-insights-privately) | To do, needs an answer from SecondStack |
| [6. Choose product suggestions privately](#6-choose-product-suggestions-privately) | To do, after step 5 |
| [7. Verify and clean up](#7-verify-and-clean-up) | To do |

Steps 1–3 give you live chat with the right data. They don't depend on the later steps.

Keep the rule-based insights and offers working until steps 5 and 6 are done. The demo chat has been removed, so chat always needs SecondStack.

## Already working

- Widget login with a short-lived token issued by the NOUR server: [server/secondstack.ts](../server/secondstack.ts), [src/secondstack-widget.tsx](../src/secondstack-widget.tsx), [setup guide](agent-integration.md#secondstack-chat-widget).
- "Ask Noura" links on accounts, transactions, categories, budgets, goals, insights and products open the live widget with an editable draft: `chatDraft` in [server/index.ts](../server/index.ts), `DraftChat` in [src/chat.tsx](../src/chat.tsx).
- Insight cards with evidence links, and one offer inside an eligible card: [src/planning.tsx](../src/planning.tsx).
- Wording for every prompt in one file: [server/agent-tasks.json](../server/agent-tasks.json). The `insights` and `recommendation` entries aren't used yet.

## 1. Put NOUR's data on the agent's bank server

Start from the [Northwind server code](https://bank-identity-demo.spot.t1a.dev/bank-api/src/index.js), which is meant to be copied, and deploy a separate NOUR version. Leave the original Northwind server unchanged.

- [ ] Decide who hosts it. The Northwind version runs as a Cloudflare Worker.
- [ ] Replace its sample customers with the NOUR accounts and ledgers from [data/](../data/), and add the product catalogue, [data/products.json](../data/products.json). Don't copy `demo-state.sqlite`. Remove the code that invents a customer for an unknown ID.
- [ ] Add one command that copies `data/` to the server and deploys it. Run it after every `npm run data:generate`, with the same `DEMO_DATE`.
- [ ] Provide four read-only endpoints: balances, transactions, spending totals for a period, and the product catalogue. Northwind has no totals endpoint and returns only five transactions.
- [ ] Set the server's "today" to the same `DEMO_DATE` as the app, and return it as `asOfDate` with every balance and spending total. Otherwise "last month" means the wrong month.
- [ ] Write the bank server's own calculations, following [business-rules.md](business-rules.md). The app and the bank server are independent and share no code. Leave [server/spending.ts](../server/spending.ts) as it is.
- [ ] Remove the public request log, or keep financial data and customer IDs out of it.
- [ ] Match each sign-in to the right customer. The Northwind code already checks the signed customer token, so keep those checks and change the settings:
  - map the token's `sub` to Emiliia or Oleg with new NOUR IDs, and reject any other value
  - use the same issuer and public key as Northwind: `https://secondstack-staging.t1a.io/api/auth/end-user-assertion` and its `/jwks` address
  - allow only the NOUR Application ID, listed in [step 2](#2-connect-the-nour-agent-to-the-bank-server)
  - set `BANK_ID_HEADER` to an empty value, so the server accepts only signed tokens

**Done when** requests without a valid token are rejected, and the server matches the app for both profiles, with no category edits saved, on:

- posted, pending and available balances for every account
- the full transaction list
- the product catalogue
- spending totals for every month from January to 15 December 2026, overall and by category

Field names and parameters: [bank server endpoints](SECONDSTACK_WIDGET_SPEC.md#proposed-bank-server-endpoints) · Rules: [business-rules.md](business-rules.md), [data-dictionary.md](data-dictionary.md) · Setup: [Northwind README](https://bank-identity-demo.spot.t1a.dev/bank-api/README.md)

## 2. Connect the NOUR agent to the bank server

The [NOUR agent](https://secondstack-staging.t1a.io/chat/agents/agent-af6f19c6467c446a71662411950327b6e626d4cb1ade2ea63f5d9dbeb29c9920/profile) already exists:

- [x] Agent published, with its **Agents API** switch on
- [x] Instructions added
- [x] HTTP API connection added
- [x] Unneeded tools turned off
- [x] NOUR Application has **Invoke** access

| Setting | Value |
| --- | --- |
| `SECONDSTACK_APP_ID` | `app_c3c728fc-1a83-4969-a46a-faa0b49eae4d` |
| `SECONDSTACK_APP_AGENT_ID` | `agent-af6f19c6467c446a71662411950327b6e626d4cb1ade2ea63f5d9dbeb29c9920` |
| `SECONDSTACK_APP_API_KEY` | Secret. Keep it only in `.env`, never in this file. |

Still to do, once the bank server from step 1 is running:

- [ ] Check that the [HTTP API connection](https://docs.secondstack.ai/agents/connections/#add-an-http-api-or-an-ssh-server) uses the new server's address and API key, allows only GET, and has **Identify the person chatting** turned on.
- [ ] Replace the agent's instructions with the [current text from the spec](SECONDSTACK_WIDGET_SPEC.md#paste-into-secondstack-instructions) and publish a new version. They cover the four endpoints, the demo date, how to read amounts, what to refuse, and JSON replies for background tasks.
- [ ] Replace the `northwindCustomer` mapping in [server/secondstack.ts](../server/secondstack.ts) with the NOUR IDs from step 1.
- [ ] In `.env`, uncomment the three NOUR values and comment out the three under "Northwind Assistant". Restart the app.

**Done when** asking for a balance in the widget returns the same figure as Home for both profiles.

## 3. Switch chat from Northwind to NOUR

- [ ] In [src/secondstack-widget.tsx](../src/secondstack-widget.tsx), replace the Northwind title, labels and error message with NOUR's, and remove the "Northwind account activity" panel.
- [ ] In [server/agent-tasks.json](../server/agent-tasks.json), remove "Do not look up Northwind accounts or transactions" from the `budget` and `goal` tasks.
- [ ] In [server/index.ts](../server/index.ts), remove "to use the Northwind demo" from the widget token error.

**Done when** the chat no longer mentions Northwind, and "How much did I spend last month?" returns AED 19,815.43 for Emiliia and AED 27,519.60 for Oleg.

## 4. Tune the prompts

**How prefilled prompts work.** When a customer selects an "Ask Noura" link, NOUR takes a question template and replaces its placeholders with details of the selected item. The customer sees the finished question, can edit it, and selects **Send to Noura**. The agent then decides which data to look up.

For example, `How am I doing on my {month} {category} budget?` becomes "How am I doing on my December 2026 Food & dining budget?"

All prefilled prompts are in [server/agent-tasks.json](../server/agent-tasks.json):

| Prompt | Placeholders |
| --- | --- |
| `budget` | `{month}`, `{category}` |
| `goal` | `{name}`, `{date}` |
| `account` | `{account}`, `{lastFour}` |
| `transaction` | `{merchant}`, `{amount}`, `{date}` |
| `category` | `{category}`, `{period}`. The period starts with a space and is blank if no dates are selected. |
| `insight` | `{title}`, `{details}`, `{start}`, `{end}` |
| `product` | `{name}`, `{type}`, `{description}`, `{benefits}`, `{fees}`, `{rate}`, `{eligibility}`, `{limits}`, `{terms}`, `{disclaimer}` |

Use only these placeholders in each prompt. The values come from `chatDraft` and `planChatDraft` in [server/index.ts](../server/index.ts), so a new placeholder needs a value there. For budgets and goals, NOUR also adds the current figures and the `instruction` text after the question. Restart the app after editing the file.

The agent's role and general rules are in the instructions of the [NOUR agent](https://secondstack-staging.t1a.io/chat/agents/agent-af6f19c6467c446a71662411950327b6e626d4cb1ade2ea63f5d9dbeb29c9920/profile) in SecondStack.

- [ ] Try every "Ask Noura" link with both profiles. Check that the agent calls the right endpoint, uses the right period, and gives a short, clear answer.
- [ ] Ask SecondStack for an event that fires when the widget has loaded. Until then, NOUR waits 1.5 seconds before enabling **Send to Noura**, because a question sent too early can join the customer's last open chat. Replace `loadWaitMs` in [src/secondstack-widget.tsx](../src/secondstack-widget.tsx) once the event exists.
- [ ] Adjust the wording where answers are weak. Put rules that apply to every chat in the agent's instructions, and only item-specific wording in the prefilled prompts.
- [ ] Shorten the `product` prompt to a question. The agent can then look up the details on the bank server.
- [ ] Shorten the budget and goal prompts. Customers currently see the `instruction` text in the message, so move it to the agent's instructions where possible.

**Done when** every prefilled question reads naturally and gets a correct, useful answer for both profiles.

## 5. Generate insights privately

The app asks the agent for insights in the background. The customer doesn't type anything and sees only the finished cards.

**First time a customer opens Home**

1. The app finds no saved insights for this customer and period.
2. The NOUR server asks the agent: "Review this customer's spending for 1–15 December and give me up to 3 insights."
3. The agent gets the customer's transactions and totals from the bank server.
4. The agent sends back its insights, for example "Shopping: AED 1,904.81 after refunds".
5. The NOUR server saves them, and the app shows one or two as cards on Home. **See all insights** shows the full list.

**Next time**, the app shows the saved cards straight away, without asking the agent.

**If the agent fails or takes too long**, the customer sees **Retry**. The rest of the app keeps working.

Today, fixed rules in `planningFigures` in [server/spending.ts](../server/spending.ts) write all the cards. After this step, the agent writes the spending and recurring-payment cards. Budget warnings still come from the rules, because the agent can't see budgets.

### Find out first

- [ ] Ask SecondStack how the NOUR server can run the agent in the background for a signed-in customer, without the run appearing in their chat history. This blocks the next group of tasks.
- [ ] Ask whether SecondStack can enforce a JSON format for these replies. That's more reliable than the prompt alone, but not required.

### What to do next:

- [ ] Add a server function that sends the `insights` prompt from [server/agent-tasks.json](../server/agent-tasks.json): its `instruction` and `example`, plus the request ID, period, currency and maximum number of insights. Give it a timeout, and a setting to turn it off and go back to the rule-based cards.
- [x] Define the reply format in the `insights` prompt: the fields, their allowed values and an example. This prompt is the one place that tells the agent the format.
- [ ] Add a schema for the agent's reply in [shared/planning.ts](../shared/planning.ts) that matches the prompt, and check every reply against it. If the structure or request ID is wrong, show **Retry**. Don't recheck the agent's text or figures. The existing `insightResponse` describes the app's cards, not the agent's reply.
- [ ] Log each run's request ID, task, status and duration. Don't log customer IDs, prompts or figures.

### Save the insights

- [ ] Save them in SQLite, per customer and period. `GET /api/assistant/insights` returns the saved ones if they exist, and asks the agent only if they don't.
- [ ] If two screens ask at the same time, run the agent once and share the result.
- [ ] Don't save failed or badly formatted replies, so **Retry** asks the agent again.
- [ ] Delete one customer's saved insights when they reset their demo data. Delete everyone's when `data/` is copied to the bank server again or the `insights` prompt changes.

### Show the cards

- [ ] Give each card a stable ID, a priority and a link to its transactions. The NOUR server sets these, not the agent.
- [ ] Combine the agent's cards with the rule-based budget warnings. Show one or two on Home, and a short message if there are none.
- [ ] Make **Dismiss** and **Ask Noura** work on the agent's cards. `hasInsight` in [server/planning.ts](../server/planning.ts) and `chatDraft` in [server/index.ts](../server/index.ts) currently look only at the rule-based ones.

**Done when**

- both profiles see their own agent-written cards on Home and in the full list
- opening Home again shows the same cards without another agent run
- each card opens its transactions, and **Dismiss** and **Ask Noura** work
- **Retry** appears when the agent is unavailable
- none of this appears in the customer's chat history

Spec: [Insights payload](SECONDSTACK_WIDGET_SPEC.md#scenario-payloads-and-ui-behavior) · Requirements: [§8.4](PROTOTYPE_SPEC.md#84-proactive-insights)

## 6. Choose product suggestions privately

- [ ] Accept an `insightId` in `POST /api/assistant/recommendations` and check that the customer owns it. `Offer` in [src/planning.tsx](../src/planning.tsx) currently sends an empty body.
- [ ] Don't call the agent when no product is available to suggest. `suggestOffer` already returns no offer in that case, so add the agent call after that check.
- [ ] Send the list of eligible products with the `recommendation` task, and update its wording in [server/agent-tasks.json](../server/agent-tasks.json), which tells the agent to call `get_eligible_products`. Split the eligibility check out of `suggestOffer` in [server/planning.ts](../server/planning.ts) so building the list doesn't record an impression.
- [ ] Show the product the agent chose. Look up its ID in the catalogue for the name and details, show no offer if the ID isn't there, and record the impression.
- [ ] Log these runs the same way as insights.
- [ ] Reuse the offer already shown in a session, as `suggestOffer` does now, so a refresh doesn't start another run.

**Done when** the agent's chosen product appears inside its insight card with NOUR's catalogue text, and the card still works with no offer or an agent failure.

Spec: [Recommendations](SECONDSTACK_WIDGET_SPEC.md#scenario-payloads-and-ui-behavior) · Requirements: [§10](PROTOTYPE_SPEC.md#10-banking-product-recommendations-and-guardrails)

## 7. Verify and clean up

- [ ] Run `npm run build` and the [manual checks](PROTOTYPE_SPEC.md#14-manual-verification-and-acceptance-criteria) at 375, 390 and 430 px.
- [ ] Sign in as each profile in turn. Confirm balances, chat, insights, offers and widget history never cross over.
- [ ] Try to get another customer's data by asking for it in chat. Confirm the agent can't.
- [ ] Ask the agent to make a payment, recommend an investment and promise a loan approval. Confirm it declines each one.
- [ ] Start the app with `DEMO_SENSITIVE_CUSTOMERS=oleg`. Confirm Oleg gets no offers but can still ask about a product.
- [ ] Stop the bank server or the agent and confirm the banking screens still work.
- [ ] Run `npm run dev` and follow the [demo walkthrough](demo-guide.md).
- [ ] Regenerate the data, redeploy the copy, and confirm both places still match.
- [ ] Remove unused Northwind code, including the `/api/secondstack/northwind-call` route.
- [ ] Update the docs to describe what was built: [SECONDSTACK_WIDGET_SPEC.md](SECONDSTACK_WIDGET_SPEC.md), [agent-integration.md](agent-integration.md), [architecture.md](architecture.md), [architecture diagram](secondstack-widget-architecture.svg), [business-rules.md](business-rules.md), [data-dictionary.md](data-dictionary.md), [demo-guide.md](demo-guide.md), [AGENTS.md](../AGENTS.md), the [demo check skill](../.agents/skills/nour-demo-check/SKILL.md) and the [README](../README.md).

**Done when** every check in the spec's [acceptance section](SECONDSTACK_WIDGET_SPEC.md#acceptance-and-live-dependencies) passes against the live NOUR agent.
