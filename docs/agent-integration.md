# Agent integration

Noura’s chat is a SecondStack agent in an embedded widget. NOUR calculates draft figures, spending insights, budget guidance and product suggestions from synthetic data and saved plans. Without the SecondStack settings, the app runs and **Ask Noura** shows that chat isn’t set up.

## SecondStack chat widget

### Set up the agent

In SecondStack, use a published agent with Agents API access enabled. Grant the Application access to invoke that agent and register `http://127.0.0.1:8765` as its widget origin.

Create `.env` from [`.env.example`](../.env.example) if you don’t have one. Set the values below for your Application and agent. The URLs shown are for SecondStack staging.

```dotenv
SECONDSTACK_APP_BASE_URL=https://secondstack-staging.t1a.io/agents/api/v1
SECONDSTACK_APP_CLIENT_TOKEN_URL=https://secondstack-staging.t1a.io/agents/api/v1/client_tokens
SECONDSTACK_APP_ID=<application ID from the embed snippet>
SECONDSTACK_APP_AGENT_ID=<agent ID from the embed snippet>
SECONDSTACK_APP_API_KEY=<server-side Application credential>
```

NOUR reads `.env` when it starts. Keep the Application credential there. The NOUR server exchanges it for a short-lived widget token tied to the signed-in demo account.

### Start NOUR

```sh
npm run dev
```

Open [http://127.0.0.1:8765/](http://127.0.0.1:8765/), sign in, and choose **Ask Noura** in the bottom navigation.

The widget shows tabs for the five newest open chats. The history button lists earlier ones. SecondStack has no setting for the number of tabs, so NOUR hides the rest with the widget’s `customCss` option in [secondstack-widget.tsx](../src/secondstack-widget.tsx).

### Try the Northwind demo

With the Northwind agent selected, ask **What’s my balance?** or **Show my recent transactions**. NOUR maps each demo sign-in to a Northwind sample account.

| NOUR demo sign-in | Northwind sample account | Expected balance |
| --- | --- | ---: |
| Emiliia | Alice Moreau | EUR 12,840.55 |
| Oleg | Bob Tanaka | USD 3,175.20 |

Northwind shows its own sample balances and chat history in the widget. NOUR’s other screens use NOUR’s demo data.

Open **Northwind account activity** in Ask Noura to see the latest request for the signed-in demo account across chats. Select **Refresh activity** after a balance or transactions question to update the HTTP status and any known failure reason. NOUR limits audit lookups to the configured Application and the signed-in demo customer.

## Open chat about an item

“Ask Noura” links on accounts, transactions, spending categories, budgets, goals, insights and products open the widget with an editable draft. Nothing is sent until the customer selects **Send to Noura**. The agent decides which data to look up.

`GET /api/assistant/draft` takes one of `accountId`, `transactionId`, `budgetId`, `goalId`, `insightId`, `productId` or `category`. A category can include `start` and `end` dates. The server checks that the item belongs to the signed-in customer. For example, `?category=Shopping&start=2026-12-01&end=2026-12-15` returns:

```json
{ "draft": "How much did I spend on Shopping from 1 Dec 2026 to 15 Dec 2026?" }
```

Drafts for budgets, goals, insights and products include their figures or details. Budgets, goals and insights exist only in NOUR. Product details can be dropped once the agent can look up the catalogue, as listed in [TODO step 4](TODO.md#4-tune-the-prompts).

## Other assistant operations

| Browser calls | Handler | Reply |
| --- | --- | --- |
| `POST /api/secondstack/client-token` | Requests a widget token for the signed-in profile | `token` |
| `GET /api/assistant/insights` | NOUR spending and plan calculations | Request ID and `insights` array |
| `POST /api/assistant/recommendations` with `{}` | NOUR offer rules | Request ID and `product`, a catalogue ID or null |
| `POST /api/assistant/budget` with `budgetId` | NOUR spending history for the selected budget | Request ID and `message` |

Schemas are in [shared contracts](../shared/contracts.ts) and [planning schemas](../shared/planning.ts). Chat history and replies stay in SecondStack.

## Future integration

The [TODO](TODO.md) covers the remaining work for this prototype. This table shows where each integration point sits.

| Integration point | Where it belongs |
| --- | --- |
| Conversational orchestration and chat history | SecondStack agent |
| Financial calculations and product catalogue for the agent | Agent’s bank server, [TODO step 1](TODO.md#1-put-nours-data-on-the-agents-bank-server) |
| Insight generation and prioritization | The agent writes insights and NOUR orders them, [TODO step 5](TODO.md#5-generate-insights-privately) |
| Product recommendations | The agent chooses from NOUR’s eligible list, [TODO step 6](TODO.md#6-choose-product-suggestions-privately) |
| Guardrails | Agent instructions, the bank server’s customer checks and NOUR’s offer rules |
| Customer memory, evaluation with Rules Studio, and cloud-hosted or on-premises models | Outside this prototype |
