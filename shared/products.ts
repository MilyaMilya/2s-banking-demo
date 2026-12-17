import products from '../data/products.json' with { type: 'json' };

export { products };
export type Product = (typeof products)[number];
