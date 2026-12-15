export const products = [
  {
    id: 'reserve', name: 'NOUR Reserve', type: 'Savings account', priority: 5, minimumIncome: 0,
    copy: 'Put monthly savings in a separate account.',
    description: 'An AED savings account with monthly interest.', benefits: 'Flexible deposits and two free withdrawals a month.',
    fees: 'AED 10 per extra withdrawal', rate: '2.5% annual variable interest', eligibility: 'UAE residents aged 18 or older',
    limits: 'Interest on balances up to AED 100,000', terms: 'Interest accrues on the daily closing balance.',
  },
  {
    id: 'everyday', name: 'NOUR Everyday', type: 'Current account', priority: 2, minimumIncome: 500000,
    copy: 'Keep everyday payments together.',
    description: 'A salary account with a debit card.', benefits: 'Free local transfers in AED.',
    fees: 'AED 20 per month without salary transfer', rate: '0% interest', eligibility: 'Monthly salary of AED 5,000 or more',
    limits: 'AED 5,000 daily ATM limit', terms: 'Salary transfer waives the monthly fee.',
  },
  {
    id: 'signature', name: 'NOUR Signature', type: 'Credit card', priority: 3, minimumIncome: 1500000,
    copy: 'Earn rewards on everyday shopping.',
    description: 'A rewards card for retail purchases.', benefits: '1% cashback on eligible spending.',
    fees: 'AED 300 annually', rate: '32% annual interest on carried balances', eligibility: 'Minimum monthly salary of AED 15,000',
    limits: 'Cashback capped at AED 120 per month', terms: 'Cash advances earn no rewards. Credit assessment applies.',
  },
  {
    id: 'flex', name: 'NOUR Flex', type: 'Personal loan', priority: 1, minimumIncome: 1000000,
    copy: 'Review fixed monthly repayment terms.',
    description: 'A fixed-rate instalment loan.', benefits: 'A predictable repayment schedule.',
    fees: '1% processing fee', rate: '8% annual interest on the reducing balance', eligibility: 'Minimum monthly salary of AED 10,000',
    limits: 'Up to AED 75,000', terms: '12 to 36 months. Subject to credit assessment.',
  },
  {
    id: 'journey', name: 'NOUR Journey', type: 'Travel card', priority: 4, minimumIncome: 0,
    copy: 'Keep travel spending separate.',
    description: 'A prepaid card for travel.', benefits: 'Hold AED, USD, EUR and GBP.',
    fees: 'AED 50 issuance fee', rate: '0% interest', eligibility: 'Adult NOUR account holders',
    limits: 'Maximum balance AED 25,000', terms: 'Conversion uses the rate shown when loading the card.',
  },
].map(product => ({ ...product, disclaimer: 'Fictional product. All rates, fees and eligibility terms are illustrative.' }));
export type Product = (typeof products)[number];
