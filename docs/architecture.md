# Architecture

```mermaid
flowchart LR
  Browser["React mobile UI"] -->|Same-origin HTTP| App["Express app server"]
  App --> Session["Demo session"]
  App --> Ledger["Shared financial calculations"]
  Ledger --> Fixtures["Synthetic JSON ledgers"]
  Ledger --> State["SQLite demo state"]
  App --> State
  App --> Agent["Validated agent HTTP client"]
  Agent -->|Mock mode| Mock["Local mock HTTP handlers"]
  Agent -->|Remote mode| Service["Compatible external service"]
  Mock --> Ledger
```

- `src/` contains the banking screens, hash navigation, phone frame and Noura UI. Fonts and imagery ship with the application. Refresh preserves the current route while the session is active.
- `server/index.ts` handles sign-in, scoped banking APIs and agent proxies. The customer session determines the ledger and all saved state. Conversation IDs and contextual record IDs are checked against the signed-in customer.
- `server/spending.ts` handles financial figures and `server/planning.ts` handles plan state and offers. Browser screens and mock replies consume these server calculations.
- `data/` contains generated account and transaction fixtures. SQLite stores category edits, plans, preferences, insight dismissals, offer events, conversations and ratings. The generator lives in `scripts/generate-data.ts`.
- `shared/` contains ledger types, plan schemas, agent schemas and the fictional product catalogue. The browser and server share those contracts.
- `server/agent-client.ts` chooses mock or remote transport, validates the response and logs request IDs, status and latency. `server/conversations.ts` stores replies and ratings per customer. A reset increments a generation counter so a reply still in flight cannot restore deleted history.

Express holds demo sessions in memory. A server restart signs users out and retains SQLite state. The browser loads assets and calls APIs from the same local origin. Default mock mode also keeps agent traffic local.
