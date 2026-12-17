---
name: nour-demo-check
description: Verify the local NOUR banking demo by signing in as both demo profiles, reconciling Home and Noura's spending totals for the same period, and checking the mobile browser layout.
---

# NOUR demo check

Read the setup and expected totals in the [README](../../../README.md#verify-and-rehearse) and the relevant browser steps in the [demo walkthrough](../../../docs/demo-guide.md). Use the default fixtures. To keep existing demo state intact while checking the banking screens, run a separate local server on a free port with `DEMO_DB_PATH=:memory:`. Chat needs SecondStack settings and works only at `http://127.0.0.1:8765/`. Follow the README for build and startup commands.

- Sign in through the browser with the first documented demo email. Confirm Home shows the expected name. Record the amount and period from the **previous month** spending row. The current-month figure covers a different period.
- Ask Noura **How much did I spend last month?** and compare the answer with Home and the README, matching the period and the amount to the fils. Check [docs/TODO.md](../../../docs/TODO.md) first: until the agent uses NOUR's data, report the mismatch as expected. Sign out through the app, then repeat with the second demo email. If the demo date or fixtures differ, report that setup and which expected values could be verified.
- Check Home, chat and Activity in a browser at 375, 390 and 430 px. Look for sideways scrolling, clipped totals and unreachable controls. Identify device emulation if used.

Report the observed amounts and periods per profile, the viewport sizes and checks that passed, and any failures or checks that could not run. If browser tooling is unavailable, report API results separately from browser checks.
