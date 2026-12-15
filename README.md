# NOUR personal banking demo

NOUR is a mobile banking prototype with two demo profiles. Balances, transactions, products and recommendations use synthetic data. Savings contributions are simulated. Noura uses a local HTTP mock by default.

## Open the demo

From the repository root, use Node.js 20.12 or later and run:

```sh
npm ci
npm run dev
```

Open [http://localhost:5173/](http://localhost:5173/). On macOS, run `open http://localhost:5173/` from another terminal. Select a demo profile or enter its email, then select **Continue**.

| Profile | Demo email | November 2026 spending |
| --- | --- | ---: |
| Emiliia | `emiliia.volynets@t1a.com` | AED 19,815.43 |
| Oleg | `oleg.mikhov@t1a.com` | AED 27,519.60 |

The demo date is **15 December 2026**. The sign-in accepts only the two listed demo addresses and uses no password.

## Verify and rehearse

Run `npm run build` for the type check and production bundle. Stop the dev server with Ctrl+C and run `npm start` to serve the build at the same URL. The [five-minute walkthrough](docs/demo-guide.md) has exact steps and expected values.

1. Sign in and compare last month's spending on Home with Noura's suggested answer and its **View transactions** total.
2. Search Activity, open a completed refund or pending purchase, and change and restore a transaction category. Refresh to check persistence.
3. Save a budget and a savings goal, open an insight's evidence and turn off marketing consent to hide offers.
4. Sign out and repeat the spending check as the other profile. Check chat history and confirm the earlier profile's conversations are absent.
5. Check the mobile layout at 375, 390 and 430 px, plus the desktop frame. Tab through chat controls and check that the composer stays visible when the viewport gets shorter.

## Regenerate or reset

Run `npm run data:generate` and restart the app to load regenerated fixtures. To choose a different demo date, set `DEMO_DATE` for both generation and startup. The walkthrough amounts assume the committed fixtures and default date.

In **Profile → Demo settings**, select **Reset conversations** or **Reset my demo data**, then confirm. A full reset restores the signed-in profile's categories and preferences and removes its plans, offer history and conversations. Use the relevant reset before a rehearsal if the profile has already been used.

## How it fits together

The React app calls the local Express server. The server reads JSON ledgers under `data/`, applies saved edits from `data/demo-state.sqlite` and uses the same spending calculations for dashboards and the mock. It forwards agent requests over HTTP. Copy the template and edit its values to connect a compatible endpoint.

```sh
cp .env.example .env
set -a
source .env
set +a
npm run dev
```

Run the commands in the same shell. The server reads the shell environment at startup. The example starts in mock mode. Change `AGENT_MODE` and `AGENT_BASE_URL` for a compatible external endpoint.

- [Agent contract and configuration](docs/agent-integration.md)
- [Architecture](docs/architecture.md)
- [Financial data dictionary](docs/data-dictionary.md)
- [Financial rules and assumptions](docs/business-rules.md)
- [Prototype requirements](docs/PROTOTYPE_SPEC.md)
