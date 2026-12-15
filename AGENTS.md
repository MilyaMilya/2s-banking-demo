# Project guidance

Use [docs/PROTOTYPE_SPEC.md](docs/PROTOTYPE_SPEC.md) for feature requirements.

- Use the demo profiles defined in the spec. All customer financial records and fixtures must be synthetic.
- Keep customer fixtures on the server. Derive customer identity from the server-managed session and enforce ownership for reads and writes, including assistant requests.
- Use one backend calculation module for UI metrics and mock agent responses. Matching filters and periods must yield the same figures.
- Before completing a milestone, run the build and the relevant [manual browser checks](docs/PROTOTYPE_SPEC.md#14-manual-verification-and-acceptance-criteria) when applicable.

- `npm ci` installs dependencies. `npm run dev` starts the frontend and backend at `http://localhost:5173/`.
- `npm run build` type-checks and bundles the app. `npm start` serves that build locally.
- `npm run data:generate` regenerates the synthetic fixtures. Restart the app to load regenerated data. Use the same `DEMO_DATE` for generation and startup when overriding the default.
- Category edits, plans, preferences and conversations are stored in `data/demo-state.sqlite`. Verify the app with the relevant browser demo in [docs/PLAN.md](docs/PLAN.md).
