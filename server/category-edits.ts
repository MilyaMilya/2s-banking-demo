import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import type { CustomerId } from './demo';

type CategoryEdit = { category: string; subcategory: string };
type StoredEdit = CategoryEdit & { transactionId: string };

const db = new Database(process.env.DEMO_DB_PATH ?? fileURLToPath(new URL('../data/demo-state.sqlite', import.meta.url)));
db.pragma('busy_timeout = 5000');
db.pragma('journal_mode = WAL');
db.exec(`CREATE TABLE IF NOT EXISTS category_edits (
  customer_id TEXT NOT NULL,
  transaction_id TEXT NOT NULL,
  category TEXT NOT NULL,
  subcategory TEXT NOT NULL,
  PRIMARY KEY (customer_id, transaction_id)
)`);

const select = db.prepare<[CustomerId], StoredEdit>(`
  SELECT transaction_id AS transactionId, category, subcategory FROM category_edits WHERE customer_id = ?
`);
const upsert = db.prepare(`INSERT INTO category_edits (customer_id, transaction_id, category, subcategory)
  VALUES (?, ?, ?, ?) ON CONFLICT (customer_id, transaction_id)
  DO UPDATE SET category = excluded.category, subcategory = excluded.subcategory`);
const remove = db.prepare('DELETE FROM category_edits WHERE customer_id = ? AND transaction_id = ?');

export const getCategoryEdits = (customerId: CustomerId) => new Map(select.all(customerId)
  .map(({ transactionId, category, subcategory }) => [transactionId, { category, subcategory }]));

export function saveCategoryEdit(customerId: CustomerId, transactionId: string, edit: CategoryEdit | null) {
  if (edit) upsert.run(customerId, transactionId, edit.category, edit.subcategory);
  else remove.run(customerId, transactionId);
}
