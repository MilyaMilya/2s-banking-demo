# Agent integration

NOUR starts in mock mode. In remote mode, the same Express application forwards requests to the configured service and validates replies before exposing them to the browser. The mock implements the supported spend question, insights, budget guidance and product recommendations. It uses the banking server's financial calculations.

## Configuration

Set variables in the shell before starting either `npm run dev` or `npm start`. The [.env template](../.env.example) can be copied and sourced as described in the [README](../README.md).

| Variable | Description |
| --- | --- |
| `AGENT_MODE` | `mock` by default. Set `remote` to use an external service. |
| `AGENT_BASE_URL` | Required in remote mode. HTTP(S) service base URL including any common path prefix. The app appends the operation path. |
| `AGENT_API_KEY` | Optional bearer token sent by the app server in remote mode. |
| `AGENT_TIMEOUT_MS` | Default 15000, a positive integer up to 120000. The app shows a retry when the agent times out or returns an invalid response. |

## Operations

| Browser calls | Agent receives | Agent reply |
| --- | --- | --- |
| `POST /api/assistant/chat` | `POST /chat`, with `message`, `conversationId` and optional `context` | IDs, message and optional rich components or spending evidence |
| `GET /api/assistant/insights` | `POST /insights` | Request ID and `insights` array |
| `POST /api/assistant/recommendations` with `{}` | `POST /recommendations` | Request ID and `product`, a catalogue ID or null |
| `POST /api/assistant/budget` with `budgetId` | `POST /budget`, with `budgetId` | Request ID and `message` |
| `GET /api/assistant/conversations`, `GET /api/assistant/conversations/:id` and `POST /api/assistant/feedback` | Stored by the application | Scoped history and ratings |

Mock endpoints add the `/mock-agents` prefix and require an internal key and session. Remote calls include a pseudonymous customer identifier and omit the browser's session cookie. Operation schemas are in [shared contracts](../shared/contracts.ts), [planning schemas](../shared/planning.ts) and the [agent client](../server/agent-client.ts).

Give each insight a stable ID. The application remembers the IDs returned for each customer during the current server run so the customer can open them in chat or dismiss them. Dismissals are saved locally and filter subsequent responses.

## Example chat exchange

The signed-in browser submits this body to `POST /api/assistant/chat`.

```json
{
  "message": "How much did I spend last month?",
  "context": { "sourceScreen": "home" }
}
```

The application adds the IDs and financial context on the outgoing `POST /chat`.

```json
{
  "requestId": "6223314d-2268-4b41-bf0f-19b7f6a0141c",
  "conversationId": "c864bc9f-6839-445f-ab5b-7a8fd069ba82",
  "customerId": "065a3489c36af371",
  "asOfDate": "2026-12-15",
  "locale": "en-AE",
  "reportingCurrency": "AED",
  "message": "How much did I spend last month?",
  "context": { "sourceScreen": "home" }
}
```

A valid response echoes the request and conversation IDs. Use the conversation ID to correlate follow-ups.

```json
{
  "requestId": "6223314d-2268-4b41-bf0f-19b7f6a0141c",
  "conversationId": "c864bc9f-6839-445f-ab5b-7a8fd069ba82",
  "message": "You spent AED 19,815.43 in November 2026, after completed refunds.",
  "spending": {
    "amountMinor": 1981543,
    "currency": "AED",
    "period": "November 2026",
    "start": "2026-11-01",
    "end": "2026-11-30"
  },
  "components": [
    {
      "type": "metric",
      "title": "November 2026 net spending",
      "amountMinor": 1981543,
      "currency": "AED"
    }
  ]
}
```

Context can also name a spending category, account, transaction, budget, goal, insight or product. The application checks ownership and bounds before forwarding. The UI supports metric, projection, budget progress, category chart, transaction list, product, notice, clarification and navigation components. Unknown component types render an unavailable notice. Malformed known components trigger a retry. Transaction references are checked against the customer's ledger. Remote product suggestions still pass local consent and offer rules. Chat has no financial action API.

## Future integration

Use the conversation ID to connect a future orchestration service to approved customer memory. Keep financial calculations, evidence retrieval, insight prioritization and catalogue access in authenticated services governed by the application. A new connector must authorize scoped calculation and retrieval calls before a service can answer accurately from account data. The current request envelope carries context identifiers and the demo date. It contains no ledger or conversation transcript.

Use request IDs, latency, status and feedback to trace replies and evaluate them with representative synthetic scenarios and Rules Studio. Validate explanations, resolved references, arithmetic and marketing guardrails before using cloud-hosted or on-premises models. Model orchestration, data retrieval connectors, evaluation infrastructure and customer memory beyond local history are future work.
