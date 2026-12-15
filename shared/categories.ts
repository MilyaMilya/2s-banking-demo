export const categories = {
  'Food & dining': ['Restaurants', 'Coffee shops', 'Food delivery', 'Fast food'],
  Groceries: ['Supermarkets', 'Specialty food', 'Convenience stores'],
  Shopping: ['Clothing', 'Electronics', 'Online retail', 'Home furnishings', 'Gifts'],
  Transportation: ['Ride hailing', 'Fuel', 'Public transit', 'Parking & tolls'],
  'Housing & utilities': ['Rent', 'Electricity & water', 'Telecom', 'Home maintenance'],
  Travel: ['Airfare', 'Hotels', 'Trip activities'],
  'Health & wellness': ['Pharmacy', 'Fitness', 'Personal care', 'Healthcare'],
  'Entertainment & subscriptions': ['Streaming', 'Software', 'Events', 'Games'],
  'Education & professional services': ['Courses', 'Professional services', 'Books'],
  'Other goods & services': ['Charity', 'Local services'],
} satisfies Record<string, string[]>;

export type Category = keyof typeof categories;
export const categoryNames = Object.keys(categories) as Category[];
