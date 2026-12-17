import { z } from 'zod';
import { northwindCall } from '../shared/contracts';
import type { CustomerId } from './demo';

const northwindCustomer: Record<CustomerId, string> = {
  emiliia: 'c-1001',
  oleg: 'c-1002',
};

const auditEntry = northwindCall.extend({
  method: z.literal('GET'),
  claims: z.object({ azp: z.string(), sub: z.string() }),
});
const bankRejection = z.enum([
  'azp not allowed', 'missing or wrong API key', 'missing end-user assertion', 'malformed assertion',
  'alg must be EdDSA', 'typ must be end-user+jwt', 'unknown kid', 'bad signature', 'wrong iss', 'wrong aud',
  'missing exp/iat', 'expired', 'iat in the future', 'lifetime over 60 s', 'htm mismatch', 'htu mismatch',
  'missing sub', 'missing jti', 'replayed jti',
]);

export async function latestNorthwindCall(applicationId: string, customer: CustomerId) {
  const reply = await fetch('https://northwind-bank-api.alex-979.workers.dev/log', {
    cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(5000),
  });
  if (!reply.ok) throw new Error('Northwind audit feed is unavailable.');
  for (const row of z.array(z.unknown()).parse(await reply.json())) {
    const entry = auditEntry.safeParse(row);
    if (!entry.success) continue;
    const { claims, path, status, reason, time } = entry.data;
    if (claims.azp === applicationId && claims.sub === northwindCustomer[customer]) {
      return { path, status, time, reason: bankRejection.safeParse(reason).data ?? null };
    }
  }
  return null;
}

function secondStackWidgetConfig() {
  const { SECONDSTACK_APP_BASE_URL, SECONDSTACK_APP_API_KEY, SECONDSTACK_APP_AGENT_ID } = process.env;
  if (!SECONDSTACK_APP_BASE_URL || !SECONDSTACK_APP_API_KEY || !SECONDSTACK_APP_AGENT_ID) {
    throw new Error('Set SECONDSTACK_APP_BASE_URL, SECONDSTACK_APP_API_KEY and SECONDSTACK_APP_AGENT_ID.');
  }
  const base = new URL(SECONDSTACK_APP_BASE_URL);
  if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash) {
    throw new Error('Set SECONDSTACK_APP_BASE_URL to an HTTPS base URL without credentials, query or fragment.');
  }
  const { SECONDSTACK_APP_ID, SECONDSTACK_APP_CLIENT_TOKEN_URL } = process.env;
  if (!SECONDSTACK_APP_ID) throw new Error('Set SECONDSTACK_APP_ID for the widget.');
  const tokenUrl = SECONDSTACK_APP_CLIENT_TOKEN_URL ? new URL(SECONDSTACK_APP_CLIENT_TOKEN_URL) : null;
  if (tokenUrl && (tokenUrl.origin !== base.origin || tokenUrl.username || tokenUrl.password || tokenUrl.search || tokenUrl.hash)) {
    throw new Error('Set SECONDSTACK_APP_CLIENT_TOKEN_URL to the documented URL on the SecondStack API origin.');
  }
  return {
    key: SECONDSTACK_APP_API_KEY,
    tokenUrl,
    widget: { applicationId: SECONDSTACK_APP_ID, agentId: SECONDSTACK_APP_AGENT_ID, scriptUrl: new URL('/agents/widget/widget.js', base.origin).href },
  };
}

// The app runs without chat when no credentials are set. Partial settings are an error.
export const secondStackWidget = process.env.SECONDSTACK_APP_ID || process.env.SECONDSTACK_APP_AGENT_ID || process.env.SECONDSTACK_APP_API_KEY
  ? secondStackWidgetConfig() : null;

const widgetToken = z.object({ token: z.string().startsWith('sswt_') });

export async function mintWidgetToken(config: ReturnType<typeof secondStackWidgetConfig>, customer: CustomerId) {
  if (!config.tokenUrl) throw new Error('The SecondStack client-token URL is missing.');
  const response = await fetch(config.tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + config.key },
    body: JSON.stringify({ end_user_id: northwindCustomer[customer], scopes: ['agents'], agent_ids: [config.widget.agentId], ttl_seconds: 900 }),
    redirect: 'error',
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    await response.body?.cancel();
    console.warn('SecondStack client-token request failed.', { status: response.status });
    throw new Error('SecondStack did not issue a client token.');
  }
  return widgetToken.parse(await response.json());
}
