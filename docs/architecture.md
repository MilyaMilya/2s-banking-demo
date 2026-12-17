# Architecture

```mermaid
flowchart LR
  Browser["React mobile UI"] -->|Same-origin HTTP| App["Express app server"]
  App --> Session["Demo session"]
  App --> Ledger["Shared financial calculations"]
  Ledger --> Fixtures["Synthetic JSON ledgers"]
  Ledger --> State["SQLite demo state"]
  App --> State
  Browser -->|Embedded chat| Widget["SecondStack chat widget"]
  App -->|Request a token for the demo account| SecondStack["SecondStack Agents API"]
  Widget --> SecondStack
```

- `src/` contains the banking screens, hash navigation, phone frame and Noura UI. Fonts and imagery ship with the application. Refresh preserves the current route while the session is active.
- `server/index.ts` handles sign-in, scoped banking APIs, chat drafts and widget tokens. The customer session determines the ledger and all saved state. Record IDs are checked against the signed-in customer.
- `server/spending.ts` handles financial figures and `server/planning.ts` handles plan state and offers. Browser screens and chat drafts use these server calculations.
- `data/` contains generated account and transaction fixtures. SQLite stores category edits, plans, preferences, insight dismissals and offer events. The generator lives in `scripts/generate-data.ts`.
- `shared/` contains ledger types, plan schemas, API schemas and access to the product catalogue in `data/products.json`. The browser and server share those contracts.
- `server/secondstack.ts` checks the SecondStack settings and requests short-lived tokens for the widget. `server/env.ts` loads `.env` before the other modules. `server/reset.ts` clears one customer’s saved demo data.

Express holds demo sessions in memory. A server restart signs users out and retains SQLite state. The browser loads assets and calls APIs from the same local origin. Chat connects to SecondStack.
