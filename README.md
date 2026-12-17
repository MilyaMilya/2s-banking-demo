# NOUR personal banking demo

NOUR is a mobile banking prototype with two demo profiles. Balances, transactions, products and recommendations use synthetic data. Savings contributions are simulated.

Noura, the assistant, is a live SecondStack agent in an embedded chat. Chat needs an internet connection and SecondStack settings. The banking screens, spending insights, budgets and product offers run locally without them.

> [!WARNING]
> **The app and the agent show different data for now.** The app uses the ledgers in `data/` plus your saved changes. The agent uses sample accounts from the Northwind server, so balances and transactions won't match. The planned fix is to give the agent's server a copy of `data/`. See the [TODO](docs/TODO.md).

## Open the demo

From the repository root, use Node.js 20.12 or later and run:

```sh
npm ci
npm run dev
```

Open [http://127.0.0.1:8765/](http://127.0.0.1:8765/). On macOS, run `open http://127.0.0.1:8765/` from another terminal. Select a demo profile or enter its email, then select **Continue**.

| Profile | Demo email | November 2026 spending |
| --- | --- | ---: |
| Emiliia | `emiliia.volynets@t1a.com` | AED 19,815.43 |
| Oleg | `oleg.mikhov@t1a.com` | AED 27,519.60 |

The demo date is **15 December 2026**. The sign-in accepts only the two listed demo addresses and uses no password.

## Turn on chat

You need a published SecondStack agent and an Application with access to it. Follow the [chat setup guide](docs/agent-integration.md) to fill in `.env`, then restart the app. `npm run dev` and `npm start` both read `.env`.

Open the app at exactly [http://127.0.0.1:8765/](http://127.0.0.1:8765/), because chat doesn't work at `localhost`.

## Verify and rehearse

Run `npm run build` for the type check and production bundle. Stop the dev server with Ctrl+C and run `npm start` to serve the build at the same URL. The [five-minute walkthrough](docs/demo-guide.md) has exact steps and expected values.

1. Sign in and check last month's spending on Home against the table above. Open it and compare the total with the listed transactions.
2. Search Activity, open a completed refund or pending purchase, and change and restore a transaction category. Refresh to check persistence.
3. Save a budget and a savings goal, open an insight's evidence and view a suggested product if available.
4. Sign out and repeat the spending check as the other profile. Confirm the earlier profile's plans and changes are absent.
5. Open **Ask Noura** from the tab and from a transaction. Confirm the chat opens and the transaction question appears as an editable draft.
6. Check the mobile layout at 375, 390 and 430 px, plus the desktop frame.

## Regenerate or reset

Run `npm run data:generate` and restart the app to load regenerated fixtures. To choose a different demo date, set `DEMO_DATE` for both generation and startup. The walkthrough amounts assume the committed fixtures and default date.

In **Profile → Demo settings**, select **Reset my demo data**, then confirm. This restores the signed-in profile's categories and preferences and removes its plans and offer history. It doesn't clear chats in the SecondStack widget.

## How it fits together

The React app calls the local Express server. The server reads JSON ledgers under `data/`, applies saved edits from `data/demo-state.sqlite`, and calculates every figure in the app. For chat, it requests a short-lived SecondStack token for the signed-in profile. The browser then connects to SecondStack through the embedded widget.

| Document | Use it for |
| --- | --- |
| [TODO](docs/TODO.md) | Remaining steps to give the live agent the same data as the app |
| [SecondStack widget spec](docs/SECONDSTACK_WIDGET_SPEC.md) | Target agent behavior, tools and payloads |
| [Agent integration](docs/agent-integration.md) | Chat setup and the assistant API |
| [Architecture](docs/architecture.md) | Code layout and data flow |
| [Demo walkthrough](docs/demo-guide.md) | Five-minute demo script |
| [Financial rules](docs/business-rules.md) and [data dictionary](docs/data-dictionary.md) | How figures are calculated and stored |
| [Prototype requirements](docs/PROTOTYPE_SPEC.md) | Original app requirements |
