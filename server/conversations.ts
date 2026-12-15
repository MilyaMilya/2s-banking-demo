import { randomUUID } from 'node:crypto';
import { db } from './database';
import { resetPlanning } from './planning';
import type { CustomerId } from './demo';
import type { ChatResponse, Turn } from '../shared/contracts';

db.exec(`CREATE TABLE IF NOT EXISTS chat_turns (
  owner TEXT NOT NULL, thread TEXT NOT NULL, request TEXT PRIMARY KEY,
  question TEXT NOT NULL, reply TEXT NOT NULL, feedback TEXT,
  created TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS thread_owner ON chat_turns(owner, thread);
CREATE TABLE IF NOT EXISTS chat_generation (owner TEXT PRIMARY KEY, generation INTEGER NOT NULL);`);

export function generation(owner: CustomerId) {
  return db.prepare<[string], number>('SELECT generation FROM chat_generation WHERE owner=?').pluck().get(owner) ?? 0;
}

export function listThreads(owner: CustomerId) {
  return db.prepare(`WITH grouped AS (
    SELECT thread AS id, min(rowid) AS first, max(rowid) AS latest, max(created) AS updated
    FROM chat_turns WHERE owner=? GROUP BY thread
  )
  SELECT id, substr(question,1,60) AS title, updated
  FROM grouped JOIN chat_turns ON chat_turns.rowid=first ORDER BY latest DESC`).all(owner);
}

export function getTurns(owner: CustomerId, id: string): Turn[] {
  return db.prepare<[string,string], { question: string; reply: string; feedback: Turn['feedback'] }>(
    'SELECT question,reply,feedback FROM chat_turns WHERE owner=? AND thread=? ORDER BY rowid'
  ).all(owner, id).map(row => ({ ...row, reply: JSON.parse(row.reply) }));
}

export function threadFor(owner: CustomerId, id?: string) {
  if (!id) return randomUUID();
  return db.prepare('SELECT 1 FROM chat_turns WHERE owner=? AND thread=?').get(owner, id) ? id : null;
}

export const recordTurn = db.transaction((owner: CustomerId, expected: number, question: string, reply: ChatResponse) => {
  if (generation(owner) !== expected) return false;
  db.prepare('INSERT INTO chat_turns(owner,thread,request,question,reply) VALUES(?,?,?,?,?)')
    .run(owner, reply.conversationId, reply.requestId, question, JSON.stringify(reply));
  return true;
});

export function rate(owner: CustomerId, requestId: string, feedback: Turn['feedback']) {
  return db.prepare('UPDATE chat_turns SET feedback=? WHERE owner=? AND request=?').run(feedback, owner, requestId).changes;
}

export const resetCustomer = db.transaction((owner: CustomerId, scope: 'chat' | 'all') => {
  db.prepare('DELETE FROM chat_turns WHERE owner=?').run(owner);
  db.prepare(`INSERT INTO chat_generation VALUES(?,1) ON CONFLICT(owner)
    DO UPDATE SET generation=generation+1`).run(owner);
  if (scope === 'all') {
    db.prepare('DELETE FROM category_edits WHERE customer_id=?').run(owner);
    resetPlanning(owner);
  }
});
