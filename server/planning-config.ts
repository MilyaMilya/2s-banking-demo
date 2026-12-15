// Illustrative demo assumptions. The context flag represents any sensitive circumstance.
export const planningRules = {
  historyMonths: 3,
  minimumTransactions: 30,
  dailyOffers: 2,
  sensitiveCustomers: (process.env.DEMO_SENSITIVE_CUSTOMERS ?? '').split(',').map(id => id.trim()),
};
