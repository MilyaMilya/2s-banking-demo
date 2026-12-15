# Financial rules and assumptions

All arithmetic uses integer minor units, with AED as the reporting currency. The generator rounds foreign amounts to AED fils using fixed illustrative rates. The app displays original and converted amounts for foreign transactions.

| Figure | Rule |
| --- | --- |
| Posted balance | Opening balance plus completed credits minus completed debits through the selected date, including transfers and reversal entries. |
| Available balance | Posted balance less pending debit holds. Failed and unposted credits do not change either balance. The balance chart uses posted balances. |
| Net spending | Completed purchases minus completed refunds, selected by posting date. Fees, transfers, salary, reversals and pending purchases are excluded. |
| Cash flow | Posted external income less posted external outflows after refunds. Internal transfers between the two demo accounts are excluded. |
| Budget actual and remaining | Current month's net spending for the selected category or all spending. Remaining equals monthly limit minus actual. |
| Budget suggestion | Mean net spending across up to three completed calendar months in the dataset. Requires at least 30 posted purchases or refunds in the budget's scope. |
| Month-end estimate | Extrapolate current variable net spending over the month's day count. Add posted recurring spending and payments expected later in the month based on the prior month. The generator makes Apple One a yearly payment, so it is omitted from monthly expectations. |
| Savings estimate | Project from the average cash flow over up to three completed months with at least 30 posted entries. Each goal independently assumes the full monthly surplus is available starting on the first of next month. Divide the remaining target by the number of scheduled contributions, rounding up, to get the required monthly saving. |
| Spending trend | Compare matching elapsed days of this month and the prior month where data covers both ranges. Category trend language requires at least 30 past entries for the category. |

Amounts and comparisons use Dubai calendar dates and the configured demo date. Uncovered periods or estimates with insufficient history show an unavailable state. Goal contributions update the goal progress in SQLite without changing account balances or posting ledger entries.

Offer impressions require consent and personalized recommendations. The app considers the fictional product's illustrative income threshold, applies per-session and per-day limits, and suppresses offers for sensitive demo profiles. Feedback retires the offer for that profile. Catalogue access is independent of consent. Products have no application or approval flow.
