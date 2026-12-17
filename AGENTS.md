# Project guidance

NOUR is a mobile banking prototype: a React and Vite frontend, an Express backend, synthetic JSON ledgers and SQLite for saved demo state. Noura, its assistant, is an embedded SecondStack chat widget.

## Where to look

- [docs/TODO.md](docs/TODO.md): remaining work, in order. Tick items off as you finish them.
- [docs/SECONDSTACK_WIDGET_SPEC.md](docs/SECONDSTACK_WIDGET_SPEC.md): target behavior and contracts for the SecondStack agent. Parts marked as proposed or target aren't built.
- [docs/PROTOTYPE_SPEC.md](docs/PROTOTYPE_SPEC.md): requirements for the banking app.
- [docs/architecture.md](docs/architecture.md) for code layout, [docs/agent-integration.md](docs/agent-integration.md) for widget setup, and [docs/business-rules.md](docs/business-rules.md) for how figures are calculated.

## Rules

- **Same data everywhere:** the app and the agent must show the same customer data. `data/` is the original, and the agent's bank server uses a copy of it. This isn't done yet; see [docs/TODO.md](docs/TODO.md). Never edit the copy by hand, and redeploy it whenever `data/` changes.
- Use the demo profiles defined in the prototype spec. All customer financial records and fixtures must be synthetic.
- Keep customer fixtures on the server. For browser requests, derive customer identity from the server-managed session. On the agent's bank server, derive it from the verified signed token. Never take it from a parameter or prompt text.
- Enforce ownership on every read and write, including assistant requests.
- In the app, use `server/spending.ts` for all figures in the UI and chat drafts. The agent's bank server is independent: it has its own code and imports nothing from the app. Both follow [docs/business-rules.md](docs/business-rules.md), so the same filters and periods must give the same figures.
- Keep the wording of every prompt NOUR sends in `server/agent-tasks.json`. The agent's general instructions are in the widget spec and are pasted into SecondStack.
- Show the agent's insights and product suggestions as returned. Don't recheck its figures. The prototype doesn't need marketing consent.
- Keep the banking screens working without network access or SecondStack credentials. Chat needs both.
- Keep the SecondStack Application credential in `.env` and on the server. Never log it, commit it or send it to the browser.
- Northwind is a separate reference demo. Keep its customer IDs, balances and logs out of NOUR's data and prompts.

## Commands

Always run the app at `http://127.0.0.1:8765/`. It's the default address and the only one where the widget works. Use `127.0.0.1`, not `localhost`. If the port is taken, ask before stopping the process that's using it. Use another `PORT` only for a temporary, isolated check of the banking screens.

- `npm ci` installs dependencies. `npm run dev` starts the frontend and backend.
- `npm run build` type-checks and bundles the app. `npm start` serves that build locally. Both `npm run dev` and `npm start` read the SecondStack settings from `.env`.
- `npm run data:generate` regenerates the synthetic fixtures. Restart the app to load them. Use the same `DEMO_DATE` for generation and startup when overriding the default.

## Verify

- Before completing a step, run the build and the relevant [manual browser checks](docs/PROTOTYPE_SPEC.md#14-manual-verification-and-acceptance-criteria). The [demo walkthrough](docs/demo-guide.md) and the [nour-demo-check skill](.agents/skills/nour-demo-check/SKILL.md) have expected values.
- Category edits, plans, preferences and offer history are stored in `data/demo-state.sqlite`. Set `DEMO_DB_PATH=:memory:` to test without changing them.
- The prototype has no automated test suite, by design.
