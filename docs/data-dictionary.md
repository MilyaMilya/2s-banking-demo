# Financial data dictionary

The default fixture set uses the demo date 2026-12-15 and covers 1 January through 15 December in Dubai business time. The generator produces separate transaction files for Emiliia and Oleg.

| File | Records |
| --- | --- |
| `data/accounts.json` | Current and savings accounts for both profiles, with account IDs, masked account and card suffixes, and opening balances in AED fils |
| `data/transactions-emiliia.json` | Emiliia's ledger |
| `data/transactions-oleg.json` | Oleg's ledger |
| `data/demo-state.sqlite` | Per-profile edits, plans, settings, offer events, assistant history and feedback. Created on startup. |

## Ledger fields

| Fields | Meaning |
| --- | --- |
| `transactionId`, `customerId`, `accountId`, `cardId` | Fixture identifiers. The server uses the session to determine which records can be read or changed. |
| `transactionDate`, `postingDate` | Event timestamp with UAE offset and Dubai calendar date. The posting date is null for unposted items. |
| `transactionType`, `status`, `direction` | Distinguish purchases, refunds, salary, transfers, fees, reversals and other ledger entries, together with their posting state and debit or credit direction. |
| `amountMinor`, `currency`, `exchangeRateToAed`, `amountAedMinor` | Positive integer amount in original minor units, original currency, fixed demo exchange rate, and rounded AED fils. AED, USD, EUR and GBP have 100 minor units per whole unit. |
| `merchantName`, `description`, `mcc` | Merchant or counterparty label, bank-style descriptor and illustrative merchant category code. |
| `relatedTransactionId` | Optional link to the original purchase, reversal or transfer pair. |
| `category`, `subcategory`, `originalCategory`, `originalSubcategory` | Current classification and original bank classification. Changes apply to one ledger entry and can be restored. Taxonomy lives in `shared/categories.ts`. |
| `recurring`, `country`, `city`, `channel` | Labels for recurring items, transaction location and payment channel. |

Merchant names, category codes, currency rates, products and account suffixes are illustrative. They carry no bank or payment-network validation.
