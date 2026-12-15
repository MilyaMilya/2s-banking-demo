# Build a mobile banking application prototype — NOUR

Develop a fully functional, visually polished, interactive mobile banking
application prototype for demonstrating AI-powered personal banking
capabilities to a prospective banking client.

Implement the application in the current workspace. Create the necessary
files, install dependencies, generate synthetic data, run the application,
test it and resolve issues before completing the task.

The result must be a working application, beyond a design proposal,
implementation plan or collection of static screens.

## 1. Project objective

Build a realistic mobile banking experience that demonstrates how an
intelligent financial assistant can be integrated into an existing banking
application.

The prototype will serve three purposes:

- Demonstrate the customer experience to business stakeholders.
- Provide a functional environment for future AI agent integration.
- Supply realistic synthetic financial data for agent development and testing.

Prioritize the following, in order:

1. High-quality visual design and customer experience.
2. Reliability during live demonstrations.
3. Functional banking analytics and consistent financial data.
4. Clean integration boundaries for future AI agents.
5. Simple, maintainable architecture.

Avoid unnecessary infrastructure, abstractions and enterprise complexity.

## 2. Reference application and visual direction

Review the following reference application before implementation:

https://nour-uae-banking-demo.nbnm-oleg.chatgpt.site/

Also review the attached reference screenshot, if available.

Use the reference as visual inspiration for the brand, design language,
typography, color palette and overall premium banking experience.

In addition, or if the website is inaccessible, proceed using the detailed design
requirements below.

### Brand identity

- Bank name: NOUR | نور
- Assistant name: Noura
- Market: United Arab Emirates
- Primary currency: AED
- Interface language: English
- Brand personality: trustworthy, sophisticated, calm, contemporary,
  personalized and welcoming.

Preserve the recognizable visual identity of the reference while
redesigning the experience specifically for mobile devices.

### Suggested color palette

- Deep emerald green: #103B32
- Dark forest green: #08271F
- Medium green: #245342
- Warm ivory background: #F7F7F2
- Champagne gold: #EADBB5
- Muted gold: #A68A52
- Sage green: #94AD8B
- White: #FFFFFF

Adjust individual colors where necessary for accessibility and contrast.

### Typography

Use an elegant editorial serif typeface for greetings and selected
headings, paired with a clean modern sans-serif typeface for navigation,
financial values and body text.

Consider fonts such as:

- Cormorant Garamond or a similar refined serif.
- DM Sans, Manrope or a similar modern sans-serif.

Use tabular numerals for financial information where appropriate.

### Visual quality expectations

The application should look like a professionally designed premium
consumer banking product.

Include:

- Carefully composed layouts.
- Consistent spacing and alignment.
- Sophisticated financial charts.
- Elegant, restrained iconography.
- Subtle shadows and borders.
- High-quality branded financial cards.
- Clear visual hierarchy.
- Smooth, restrained transitions.
- Thoughtful empty, loading and error states.
- Subtle UAE-inspired architectural or geometric visual elements.

Incorporate the architectural photography and warm natural materials
suggested by the reference where they improve the composition.

Bundle important visual assets and fonts locally to ensure reliable demos.

Avoid:

- Generic admin dashboard aesthetics.
- Excessive gradients and glassmorphism.
- Oversized headings that consume valuable screen space.
- Excessively rounded cards.
- Unnecessary decorative elements.
- Emojis as navigation icons.
- Generic AI sparkle icons throughout the interface.
- Dense desktop tables squeezed into mobile screens.
- Placeholder images and unfinished sections.

Treat visual design as a primary deliverable.

## 3. Application format and technology

Build a mobile-first web application that runs on localhost and can be
demonstrated in a desktop browser without a mobile emulator.

### Desktop presentation

When opened on a laptop:

- Display the application centered within a realistic mobile device frame.
- Target a viewport of approximately 390 × 844 CSS pixels.
- Use an understated, elegant surrounding background.
- Keep the application fully usable through mouse and keyboard.
- Scale the frame appropriately for smaller laptop displays.
- Support natural scrolling inside the mobile application.
- Keep the bottom navigation in place.
- Avoid nested, competing scrollbars.

The surrounding desktop canvas should remain minimal. Do not add an
unnecessary presentation dashboard around the phone.

### Mobile presentation

When opened on a real mobile-sized viewport:

- Remove the decorative device frame.
- Use the full available screen.
- Respect safe areas and mobile keyboard behavior.
- Prevent horizontal scrolling.

### Preferred technology stack

If the repository is empty, use:

- React
- TypeScript
- Vite
- Tailwind CSS or a concise CSS design system
- Lucide React for icons
- Recharts or a similarly lightweight charting library
- Node.js with Express for the local backend
- SQLite for mutable application state
- JSON files for synthetic transaction fixtures and reference data

Use compatible, stable package versions.

If an existing repository already provides an appropriate stack, reuse it
where practical.

Keep everything in one repository.

Provide a single development startup command:

    npm run dev

The command should start both frontend and backend.

After initial dependency installation, the prototype should work locally
without external services, API keys, cloud infrastructure or internet
access.

Do not introduce:

- Microservices
- Docker requirements
- Kubernetes
- Cloud databases
- External authentication providers
- LLM SDKs
- Vector databases
- Agent orchestration frameworks
- Unnecessary state management libraries

Use simple modules with clearly defined responsibilities.

## 4. Authentication and customer isolation

Implement a working email-only demo login flow.

Create exactly two registered customer profiles:

| Customer        | Email                      |
|-----------------|----------------------------|
| Emiliia Volynets| emiliia.volynets@t1a.com   |
| Oleg Mikhov     | oleg.mikhov@t1a.com        |

### Login experience

Create a polished branded welcome screen with:

- NOUR logo.
- Short welcoming message.
- Email input.
- Continue button.
- Subtle indication that this is a demonstration environment.

Authentication behavior:

- Accept only the two predefined email addresses.
- Normalize whitespace and capitalization.
- Validate email formatting.
- Reject unknown email addresses with a helpful message.
- Do not require passwords or verification codes.
- Do not send real emails.
- Establish a server-managed session after a successful login.
- Preserve the session across browser refreshes.
- Provide a working logout option.
- Redirect unauthenticated requests to the login screen.

Use an opaque session identifier stored in an HttpOnly cookie.

Determine the authenticated customer on the backend from the session.

Never trust a user ID provided by the frontend to determine ownership
of financial data.

Customer isolation must cover:

- Transactions
- Accounts
- Balances
- Budgets
- Savings goals
- Assistant conversations
- Insights
- Preferences
- Recommendations
- Feedback

Clear customer-specific frontend state on logout.

Switching between the two users must visibly change the financial
profile and personalized content.

This is a demonstration-only email identification mechanism. It does
not verify email ownership and must not be described as production-grade
authentication.

## 5. Synthetic banking data

Generate approximately 1,000 realistic synthetic transactions per
customer, for approximately 2,000 transactions in total.

Generate the actual JSON files as part of the implementation.

Include a deterministic data generation script using a configurable
random seed so the dataset can be reproduced.

### Date range

Use the current calendar year, from January 1 through the application
demo date.

For the initial dataset, use December 15, 2026 as the demo date and
generate transactions from January 1, 2026 through December 15, 2026.

Centralize the demo date in configuration.

All dashboards, relative dates, comparisons and assistant responses
must use the same demo date.

Allow regenerating data for another date through configuration.

Do not generate completed transactions in the future.

### Customer profiles

Create two meaningfully different fictional financial profiles.

All financial attributes must be synthetic and unrelated to the real
financial circumstances of the named users.

#### Emiliia Volynets

Illustrative profile:

- Regular monthly salary.
- Healthy savings balance.
- Frequent dining, shopping, travel and wellness expenses.
- Several recurring subscriptions.
- An active travel-related savings goal.
- Increasing spending in one or two discretionary categories.
- A realistic opportunity to reduce recurring expenses.

#### Oleg Mikhov

Illustrative profile:

- Different salary and account balances.
- Higher transportation, technology and household spending.
- Recurring household commitments.
- An active long-term savings goal.
- Occasional large electronics purchases.
- A different pattern of spending anomalies and budget challenges.

Ensure the two customers produce visibly different charts, insights,
recommendations and assistant responses.

### Accounts

Provide each customer with at least:

- One current account.
- One savings account.
- One associated payment card.

Use fictional account identifiers and masked card numbers.

Define opening balances and derive current balances from the transaction
ledger.

Ensure balances reconcile correctly.

### Currency support

Support four currencies:

- AED
- USD
- EUR
- GBP

Use AED as the reporting currency.

Store original currency amounts and AED equivalents.

Use configurable, illustrative exchange rates.

Clearly identify exchange rates as demo rates.

### Transaction taxonomy

Create a configurable merchant category hierarchy containing:

- 10 high-level spending categories.
- 36 spending subcategories.
- Relevant four-digit merchant category codes where applicable.

Suggested high-level categories:

1. Food & dining
2. Groceries
3. Shopping
4. Transportation
5. Housing & utilities
6. Travel
7. Health & wellness
8. Entertainment & subscriptions
9. Education & professional services
10. Other goods & services

Use an illustrative MCC mapping where the bank's official taxonomy
is unavailable. Document that it requires client validation.

Model salaries, incoming transfers, internal transfers, refunds and bank
fees separately from the merchant spending hierarchy where appropriate.

### Example merchants

Include a realistic mix of UAE and international merchants, such as:

- Careem
- Talabat
- Deliveroo
- Carrefour
- Spinneys
- Dubai Mall merchants
- Amazon.ae
- Noon
- Emirates
- Etihad Airways
- DEWA
- du
- e&
- ADNOC
- ENOC
- RTA
- Netflix
- Spotify
- Apple
- Starbucks
- % Arabica

Use fictional merchants where additional variety is useful.

### Transaction structure

Each transaction should have a stable structure similar to:

{
  "transactionId": "txn_000001",
  "customerId": "customer_001",
  "accountId": "account_001",
  "cardId": "card_001",
  "transactionDate": "2026-11-12T14:30:00+04:00",
  "postingDate": "2026-11-13",
  "merchantName": "Careem",
  "description": "Careem ride",
  "transactionType": "purchase",
  "direction": "debit",
  "amountMinor": 4850,
  "currency": "AED",
  "amountAedMinor": 4850,
  "exchangeRateToAed": 1,
  "category": "Transportation",
  "subcategory": "Ride hailing",
  "originalCategory": "Transportation",
  "originalSubcategory": "Ride hailing",
  "mcc": "4121",
  "status": "completed",
  "relatedTransactionId": null,
  "country": "AE",
  "city": "Dubai",
  "channel": "card"
}

Use integer minor currency units or an appropriate decimal implementation
to prevent floating-point financial errors.

Extend this structure where necessary.

### Required financial patterns

Do not generate uniformly random transactions.

Create realistic patterns that support meaningful demonstrations and
future AI testing.

Include:

- Monthly salary payments.
- Incoming transfers.
- Internal transfers between accounts.
- Monthly rent or housing payments.
- Recurring utility bills.
- Regular grocery purchases.
- Dining and coffee purchases.
- Weekend spending patterns.
- Monthly subscriptions.
- Annual subscriptions where supported by the available history.
- International purchases.
- Foreign currency purchases.
- Bank fees.
- Completed refunds linked to original purchases.
- Partial refunds.
- Recent pending transactions.
- Unusually large purchases.
- Potential duplicate charges.
- Increasing spending trends.
- Seasonal travel expenses.
- Budget overruns.
- Categories with potential savings opportunities.

Maintain realistic transaction frequency, merchant repetition, amounts
and relationships.

### Suggested data files

data/
  customers.json
  accounts.json
  cards.json
  transactions-emiliia.json
  transactions-oleg.json
  categories.json
  exchange-rates.json
  products.json

Keep customer financial fixtures on the server side.

## 6. Application navigation

Use five primary bottom navigation items:

1. Home
2. Activity
3. Ask Noura
4. Plan
5. Profile

Make Ask Noura visually prominent while keeping it consistent with
the banking brand.

Provide contextual navigation between related screens.

Every visible interactive control must work.

Exclude unrelated functionality such as real money transfers, bill
payments, card issuance, card blocking and payment authorization.

Do not display nonfunctional buttons simply because they exist in the
reference application.

## 7. Screen requirements

### 7.1 Home

Create a premium personalized financial overview.

Include:

- NOUR branding.
- Personalized greeting using the authenticated customer's first name.
- Profile avatar or initials.
- Notification entry point with working content.
- Total available balance.
- Show/hide balance control.
- Account summary.
- Historical balance sparkline.
- Current-month spending summary.
- Comparison with the equivalent elapsed period of the previous month.
- Category spending visualization.
- Personalized financial insight.
- Recent transactions.
- Budget or savings goal progress.
- Contextual access to Noura.

The first screen should immediately communicate financial position and
the value of the assistant.

Avoid showing every possible metric simultaneously.

Use progressive disclosure and attractive detail screens.

Tapping a balance, spending category, transaction or insight should
open the relevant details.

### 7.2 Accounts

Accessible from the Home screen.

Include:

- Current and savings account balances.
- Masked account identifiers.
- Account-specific transaction history.
- Balance history chart.
- Account details.
- Contextual entry point for Noura.

### 7.3 Activity

Create a searchable, filterable transaction experience.

Support:

- Search by merchant or transaction description.
- Date range.
- Account.
- Category and subcategory.
- Currency.
- Transaction type.
- Completed and pending status.
- Amount range.
- Sorting by date and amount.
- Largest purchases.
- Refunds.
- Fees.
- Recurring payments.

Group transactions by date in a mobile-friendly list.

Use recognizable merchant icons or carefully designed initials.

Show:

- Merchant.
- Category.
- Date.
- Amount.
- Original currency where relevant.
- Transaction status.

Selecting a transaction must open a detail screen or bottom sheet.

### 7.4 Transaction details

Include:

- Merchant information.
- Original amount and currency.
- AED equivalent.
- Exchange rate where applicable.
- Transaction and posting dates.
- Account or card.
- Category and subcategory.
- Status.
- Related refund or purchase, where applicable.

Support working actions:

- Change category.
- Change subcategory.
- Restore original bank category.
- View related transactions.
- Ask Noura about this transaction.

Persist category changes and immediately update affected analytics.

Keep original bank classifications immutable.

### 7.5 Spending analytics

Accessible from Home and Activity.

Include:

- Spending by category.
- Spending by merchant.
- Spending by currency.
- Monthly spending trends.
- Historical comparisons.
- Largest purchases.
- Income versus expenses.
- Net cash flow.
- Recurring payments.
- Fees and refunds.

Support period selection:

- Current month.
- Previous month.
- Last three completed months.
- Last six completed months.
- Year to date.
- Custom date range.
- Last twelve completed months when sufficient data exists.

Use interactive charts appropriate for mobile screens.

Selecting a chart segment should open the underlying transactions.

All displayed numbers must reconcile with transaction details.

### 7.6 Plan

Provide two primary sections:

- Budgets
- Savings goals

#### Budgets

Implement working functionality to:

- Create a monthly budget.
- Select a spending category or overall spending.
- Edit a budget.
- Delete a budget with confirmation.
- Track actual spending.
- Display remaining budget.
- Display percentage used.
- Highlight overspending.
- Forecast month-end spending.
- View historical spending relevant to the budget.
- Request a suggested budget from Noura.
- Request insights on monthly spending vs. budget and recommendations from Noura.

#### Savings goals

Implement working functionality to:

- Create a savings goal.
- Enter a target amount.
- Select a target date.
- Define the current saved amount.
- Edit or delete a goal.
- Update simulated progress.
- Calculate required monthly savings.
- Display feasibility based on historical cash flow.
- Display a projected completion date when calculable.

Goal progress is simulated planning information. Updating it must not
silently move funds or change the account ledger.

Persist all changes per customer.

### 7.7 Products

Accessible through Profile, relevant insights and assistant responses.

Create a small fictional banking product catalogue containing examples of:

- Savings accounts.
- Current accounts.
- Credit cards.
- Personal loans.
- Travel-related banking products.

Each product should include structured fields for:

- Product ID.
- Product name.
- Description.
- Benefits.
- Fees.
- Illustrative interest or profit rates.
- Eligibility conditions.
- Limits.
- Terms.
- Marketing-approved demo copy.
- Recommendation priority.
- Required disclaimers.

Provide working product detail screens.

Clearly identify fictional terms as illustrative.

Do not implement real applications or approval decisions.

### 7.8 Profile and settings

Include:

- Customer name.
- Masked contact details.
- Account preferences.
- Default reporting currency.
- Marketing consent toggle.
- Personalized recommendation preferences.
- Conversation history management.
- Logout.

Provide a discreet, clearly separated demo settings section with:

- Reset current customer's demo data.
- Reset assistant conversation.
- View demo data date.

Require confirmation for destructive resets.

## 8. AI assistant and agent integration

IMPORTANT: Actual AI agents will be developed separately.

Do not implement an LLM, a multi-agent framework, advanced intent
classification, semantic retrieval or a production recommendation engine.

Implement the customer-facing experience, HTTP integration contracts
and functional mock responses.

The interface must be ready to connect to external agents later
without rewriting the UI.

### 8.1 Assistant experience

Create a dedicated full-screen conversational interface for Noura.

Include:

- Branded assistant avatar.
- Personalized welcome message.
- One suggested question in mock mode.
- Conversation history.
- Customer and assistant message bubbles.
- Typing/loading indicator.
- Message composer.
- Send button.
- New conversation action.
- Helpful error messages.
- Positive and negative feedback controls.

Support rich response components:

- Text answers.
- Financial metric cards.
- Category breakdowns.
- Small interactive charts.
- Transaction lists.
- Budget progress cards.
- Savings projections.
- Product cards.
- Information notices.
- Clarification options.
- Navigation buttons.

Navigation buttons may open relevant application screens.

The assistant must not directly execute financial actions or modify
budgets, goals or transaction categories through chat in this version.

Customers can perform those actions through the regular application UI.

### 8.2 Contextual assistant entry points

Allow customers to open Noura from:

- Home.
- A transaction.
- An account.
- A spending category.
- A budget.
- A savings goal.
- A proactive insight.
- A banking product.

Pass structured context to the assistant when opened from another screen.

Pass the source screen and relevant identifiers for future agent use.

### 8.3 HTTP integration architecture

All assistant interactions must use real HTTP requests, including
interactions with the mock implementation.

Use the following logical flow:

Mobile UI
→ Application backend
→ Agent HTTP client
→ Mock agent endpoint or external agent endpoint

Keep the frontend independent of the agent implementation.

The application backend should expose routes similar to:

POST /api/assistant/chat
GET  /api/assistant/insights
GET  /api/assistant/recommendations
GET  /api/assistant/conversations
GET  /api/assistant/conversations/:id
POST /api/assistant/feedback

Implement local mock agent HTTP handlers under a separate route namespace,
such as:

POST /mock-agents/chat
POST /mock-agents/insights
POST /mock-agents/recommendations

The mock handlers may run inside the same Node.js process.

Avoid introducing another independently deployed application.

Protect mock agent routes from unauthenticated direct access and
unauthorized customer selection.

Provide configuration similar to:

AGENT_MODE=mock
AGENT_BASE_URL=http://localhost:3001/mock-agents
AGENT_TIMEOUT_MS=15000
AGENT_API_KEY=

Support switching to:

AGENT_MODE=remote

Keep remote credentials on the server.

Use a small, clearly defined integration module for external agent
communication.

Do not scatter agent URLs or HTTP request logic across UI components.

The mock and remote implementations must use the same request and
response schemas.

Keep agent request payloads minimal. Do not automatically transmit the
entire transaction history with every message.

Document how a future agent can retrieve authorized transaction data
and customer context.

### 8.4 Example agent request

{
  "requestId": "req_001",
  "conversationId": "conv_001",
  "customerId": "customer_001",
  "message": "How much did I spend last month?",
  "locale": "en-AE",
  "reportingCurrency": "AED",
  "asOfDate": "2026-12-15",
  "context": {
    "sourceScreen": "spending",
    "category": null,
    "accountId": null,
    "transactionId": null
  }
}

The backend must populate and validate customer identity using the
authenticated session.

### 8.5 Example agent response

{
  "requestId": "req_001",
  "conversationId": "conv_001",
  "status": "success",
  "message": "You spent AED 1,250 in November.",
  "components": [
    {
      "type": "metric",
      "title": "Net spending",
      "amountMinor": 125000,
      "currency": "AED"
    },
    {
      "type": "navigation",
      "label": "View transactions",
      "destination": "transactions",
      "filters": {
        "month": "2026-11"
      }
    }
  ],
  "suggestedQuestions": [],
  "disclosures": []
}

The numeric values above are illustrative.

Actual financial values returned by mock endpoints must be calculated
from the authenticated customer's dataset.

Define TypeScript types and runtime validation for requests and responses.

Render only supported component types and allowlisted navigation
destinations.

Provide graceful fallback behavior for unsupported response components.

### 8.6 Mock assistant scenarios

Implement one suggested question for both customers.

> How much did I spend last month?

Send it through the HTTP integration in section 8.3. Use the signed-in
customer's transactions for the previous completed calendar month.
Show the amount, period and a link to the matching transactions.

For other messages, point the customer to the supported question.
Leave additional scenarios, follow-up reasoning, intent recognition and
clarification to the upcoming agent implementation.
### 8.7 Proactive insights

Display personalized insights outside the chat interface.

Examples:

- Dining spending has increased compared with the previous month.
- A recurring subscription may deserve review.
- A monthly budget is likely to be exceeded.
- A savings goal is ahead of schedule.
- A unusually large transaction has been detected.
- Bank fees increased this quarter.
- A projected upcoming expense may reduce available cash.

Each insight should include:

- Stable insight ID.
- Type.
- Short title.
- Explanation.
- Relevant financial values.
- Analysis period.
- Priority.
- Supporting transaction references where applicable.
- Suggested next step.
- Dismiss action.
- Ask Noura action.

Display only the most relevant one or two insights on Home.

Provide access to additional insights through a detail screen.

Implement simple deterministic prioritization for the mock data.

Leave advanced pattern detection, scoring, reliability assessment and
personalization to the future insight agent.

## 9. Financial calculation rules

Use one shared backend calculation module for the dashboard, charts,
budgets and mock assistant. Identical filters and periods must yield
identical results throughout the app.

### Periods and evidence

- Use the configured demo date in Asia/Dubai. Default to three completed
  calendar months unless a specific period is requested.
- Support six- and twelve-month views where history allows. Show actual
  coverage when data is incomplete. Compare month-to-date figures with
  the equivalent elapsed period in the previous month.
- Generally require 30 relevant transactions for analytical conclusions.
  Show factual totals and individual transactions even with less data.

### Spending, income and currencies

- Net purchase spending equals completed purchases less completed refunds.
  Use posting dates and count each full or partial refund once.
- Show fees separately and disclose when they are included in outflows.
- Break down completed income into salary and eligible incoming transfers.
  Exclude internal transfers from income and spending.
- Exclude pending items from posted totals. Disclose any inclusion in
  available balances or projections.
- Use consistent exchange rates and rounding for the reporting currency.
  Show the original amount and currency in transaction details.

### Prototype estimates

Keep thresholds for unusual purchases, subscriptions, trends, budgets,
affordability, insights and offer frequency together in a small configuration
file. Document provisional assumptions and label estimates clearly.

- Forecast month-end variable spending from the daily average so far.
  Add known fixed commitments once, accounting for amounts already paid.
- Estimate monthly savings from average monthly income less average
  monthly outflows over completed months.
- Divide the remaining goal amount by the remaining contribution periods
  to estimate the required contribution.

Show an unavailable estimate if required inputs are missing or a divisor
is zero. Keep illustrative thresholds distinct from client-approved rules.
## 10. Banking product recommendations and guardrails

Implement enough deterministic checks to demonstrate the intended
customer experience.

Leave the full recommendation engine to future agent development.

### Product recommendations

Support:

- Customer marketing consent.
- Opt-out preferences.
- Simple mock eligibility conditions.
- Bank-defined product priority.
- Recommendation frequency limits.
- Repetition suppression.
- Customer dismissal.
- Positive and negative feedback.
- Recommendation event logging.

Suppress promotional recommendations when customer context indicates any of the following.

- Financial hardship.
- Complaints.
- Job loss.
- Bereavement.
- Sensitive personal circumstances.

Use a predefined customer context flag for suppression in the demo.

Do not build a general-purpose emotion detection model.

Customers should still be able to request factual product information
when marketing consent is disabled.

Use product descriptions and terms from the local product catalogue.

Never invent product fees, rates or eligibility conditions.

### Security and behavioral guardrails

Implement appropriate prototype-level safeguards:

- Mask sensitive account and card information.
- Enforce server-side customer data isolation.
- Validate incoming requests and agent responses.
- Avoid exposing internal instructions or implementation details.
- Prevent unsupported assistant actions.
- Reject requests for another customer's information.
- Reject requests to execute unauthorized banking operations.
- Avoid specific investment recommendations.
- Never guarantee credit approval.
- Clearly label forecasts and affordability calculations as estimates.
- Avoid logging sensitive financial information unnecessarily.
- Provide customer-friendly errors without stack traces.

Do not claim regulatory compliance or production readiness.

## 11. Reliability and error handling

Keep error handling lightweight for the live demo.

- Validate essential inputs and show short inline messages.
- Show a loading indicator and prevent duplicate submissions while waiting.
- If an agent request fails, times out or returns an invalid response,
  show one friendly message and allow the user to send the request again.
  Keep banking screens usable and respect the configured agent mode.
- Preserve navigation and saved state across refreshes. Discard stale
  responses after logout or a customer switch.
## 12. Monitoring and future integration

Implement lightweight local logging for:

- Agent request IDs.
- Conversation IDs.
- Agent operation type.
- Response status.
- Response latency.
- Customer feedback.
- Recommendation impressions.
- Recommendation dismissals.
- Guardrail events.

Use pseudonymous customer identifiers.

Avoid unnecessary raw message and financial payload logging.

Keep the implementation small.

Document future integration points for:

- Conversational orchestration.
- Financial calculation services.
- Insight generation and prioritization.
- Product catalogue retrieval.
- Product recommendation agents.
- Customer memory.
- Guardrails.
- Evaluation and Rules Studio testing.
- Cloud-hosted and on-premises AI models.

Do not implement those external platforms or model integrations.

## 13. Suggested repository organization

Use a simple structure similar to:

src/
  components/
  screens/
  features/
  hooks/
  services/
  styles/
  types/

server/
  routes/
  auth/
  calculations/
  agents/
    agentClient.ts
    mock/
    contracts/
  storage/

data/
  fixtures/
  reference/

scripts/
  generate-data.ts

docs/
  architecture.md
  agent-integration.md
  data-dictionary.md
  business-rules.md
  demo-guide.md

README.md
.env.example
package.json

Adapt the structure if a simpler alternative works better.

Avoid unnecessary architectural layers.

## 14. Manual verification and acceptance criteria

Run the project build and walk through the demo in a browser. Skip new
unit tests, test frameworks and automated test suites for this prototype.

### Quick demo checklist

- Sign in as each customer. Confirm the balances and activity differ,
  refresh the page, and check that logout clears the previous user's data.
- Check the spending chart against its transaction list. Spot-check a
  refund and a pending payment.
- Ask the single suggested question. Confirm an HTTP request is made
  and the reply matches last month's spending for the signed-in customer.
- Search for a transaction, change its category and restore it.
- Save a budget or goal, refresh and check that the update persists.
- Open a proactive insight and verify that opting out hides promotional offers.

Visual quality:

- Review the application at 375px, 390px and 430px mobile widths.
- Review desktop presentation at typical laptop resolutions.
- Verify there is no accidental horizontal scrolling.
- Verify the keyboard and message composer do not obscure chat content.
- Verify charts and currency values fit their containers.
- Verify all important text is readable.
- Verify touch targets are comfortably sized.
- Verify no broken assets or unexpected console errors exist.

Capture screenshots of the major screens when browser tooling is
available.

Inspect the screenshots and refine the design before finishing.

Do not stop after the first technically working version.

## 15. Documentation and deliverables

Provide the following:

1. Complete working application source code.
2. Generated JSON transaction datasets for both customers.
3. Reproducible synthetic data generation script.
4. Functional local backend.
5. Mock agent HTTP endpoints.
6. Configurable remote agent HTTP client.
7. Typed agent request and response contracts.
8. Example API requests and responses.
9. Short manual checklist in the README.
10. README with clear setup instructions.
11. Architecture documentation.
12. Financial data dictionary.
13. Business rule assumptions and formulas.
14. Agent integration guide.
15. Demo walkthrough.

The README must be understandable to someone who is not a mobile
application developer.

Include exact commands for:

- Installing dependencies.
- Starting the application.
- Opening it in the browser.
- Logging in.
- Regenerating transactions.
- Resetting demo data.
- Performing the manual demo check.
- Configuring external agent endpoints.

Include a short explanation of how the frontend, backend, JSON fixtures,
SQLite state and future agents interact.

## 16. Demo walkthrough

Prepare a repeatable five-minute demonstration covering:

1. Log in as Emiliia.
2. Review the personalized financial dashboard.
3. Open a proactive spending insight.
4. Drill down into supporting transactions.
5. Ask Noura “How much did I spend last month?”
6. Open the matching transactions and compare the total with Noura’s answer.
7. Review subscriptions and potential savings.
8. Create or update a budget.
9. Review a savings goal.
10. Demonstrate a product recommendation and marketing consent.
11. Log out and sign in as Oleg.
12. Demonstrate how the financial data and insights change.

Ensure the generated data makes each demonstration step meaningful.

Document the suggested question and expected result for each customer using the generated data.

## 17. Implementation approach

Work autonomously through these stages:

1. Inspect the existing repository and visual references.
2. Select the simplest suitable implementation architecture.
3. Establish design tokens and reusable mobile UI components.
4. Define data schemas and generate realistic financial fixtures.
5. Implement authentication and customer isolation.
6. Implement shared financial calculations.
7. Build the core banking screens.
8. Implement agent contracts and mock HTTP endpoints.
9. Connect assistant conversations and proactive insights.
10. Add persistence, guardrails and error handling.
11. Build the app and manually verify the main demo journey.
12. Inspect the visual result and improve the design.
13. Complete documentation and demo instructions.

When a requirement is underspecified, choose a reasonable prototype
default and document the assumption.

Keep future agent functionality clearly separated from the working
banking application.

Do not expand the scope into a production banking platform.

## 18. Final response

After implementation, provide a concise completion summary containing:

- What was implemented.
- Local application URL.
- Exact startup commands.
- Demo login credentials.
- Recommended demo walkthrough.
- Location of synthetic transaction files.
- Location of agent integration configuration.
- Build result and manual checks completed.
- Known limitations.
- Remaining work for real agent integration.

Clearly distinguish working functionality, simulated functionality and
future development.

Only report verification steps that were actually performed.
