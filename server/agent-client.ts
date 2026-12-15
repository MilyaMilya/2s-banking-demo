import { randomBytes, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { demoDate, type CustomerId } from './demo';
import { customerKey } from './planning';
import { agentChatRequest, agentFields, chatResponse } from '../shared/contracts';
import { insightResponse } from '../shared/planning';
import { products } from '../shared/products';

const mode = z.enum(['mock', 'remote']).parse(process.env.AGENT_MODE ?? 'mock');
const timeout = z.coerce.number().int().positive().max(120000).parse(process.env.AGENT_TIMEOUT_MS ?? 15000);
const remote = mode === 'remote' ? new URL(process.env.AGENT_BASE_URL ?? '') : null;
if (remote && (!['http:', 'https:'].includes(remote.protocol) || remote.search || remote.hash || remote.username || remote.password))
  throw new Error('Set AGENT_BASE_URL to an HTTP(S) base URL without credentials, query or fragment.');
export const mockKey = randomBytes(32).toString('hex');
const envelope = z.strictObject(agentFields);
export const requests = {
  chat: agentChatRequest, insights: envelope, recommendations: envelope,
  budget: envelope.extend({ budgetId: z.uuid() }),
};
const responses = {
  chat: chatResponse, insights: insightResponse,
  recommendations: z.strictObject({ requestId: z.uuid(), product: z.enum(products.map(item => item.id)).nullable() }),
  budget: z.strictObject({ requestId: z.uuid(), message: z.string().trim().min(1).max(2000) }),
};
export type Operation = keyof typeof requests;
export const remoteMode = !!remote;

export async function callAgent(operation: Operation, owner: CustomerId, cookie: string, port: number, payload: object): Promise<z.output<(typeof responses)[Operation]>> {
  const requestId = randomUUID();
  const input = requests[operation].parse({ ...payload, requestId, customerId: customerKey(owner),
    asOfDate: demoDate, locale: 'en-AE', reportingCurrency: 'AED' });
  const base = remote ? remote.href.replace(/\/$/, '') : 'http://127.0.0.1:' + port + '/mock-agents';
  const headers = new Headers({ 'content-type': 'application/json' });
  if (remote) {
    if (process.env.AGENT_API_KEY) headers.set('Authorization', 'Bearer ' + process.env.AGENT_API_KEY);
  } else {
    headers.set('x-nour-mock-key', mockKey);
    headers.set('cookie', cookie);
  }
  const started = performance.now();
  let status = 'failed';
  try {
    const reply = await fetch(base + '/' + operation, {
      method: 'POST', headers, body: JSON.stringify(input), redirect: 'error', signal: AbortSignal.timeout(timeout),
    });
    if (!reply.ok) throw new Error('Agent unavailable');
    const result = responses[operation].parse(await reply.json());
    if (result.requestId !== requestId || ('conversationId' in input &&
      (!('conversationId' in result) || result.conversationId !== input.conversationId))) throw new Error('Mismatched reply');
    status = 'success';
    return result;
  } finally {
    console.info({ operation, requestId, customer: input.customerId,
      conversationId: 'conversationId' in input ? input.conversationId : undefined,
      status, latencyMs: Math.round(performance.now() - started) });
  }
}
