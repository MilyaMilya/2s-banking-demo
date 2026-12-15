import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';

export const db = new Database(process.env.DEMO_DB_PATH ?? fileURLToPath(new URL('../data/demo-state.sqlite', import.meta.url)));
db.pragma('busy_timeout = 5000');
db.pragma('journal_mode = WAL');
