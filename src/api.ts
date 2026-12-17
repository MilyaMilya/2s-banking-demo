import { useEffect, useState } from 'react';
import { homeResponse } from '../shared/contracts';

const sessionChangeKey = 'nour.demo.session-change';
let viewVersion: string | undefined;
let viewRevision = 0;

export function setViewSession(version?: string) {
  viewVersion = version;
  viewRevision++;
}

export function isViewSession(version: string) {
  return version === viewVersion;
}

export function announceSessionChange() {
  try {
    localStorage.setItem(sessionChangeKey, crypto.randomUUID());
  } catch {
    // The server still rejects requests from a view bound to an old session.
  }
}

export function watchSessionChanges(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === sessionChangeKey) onChange();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(sessionChangeKey, onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(sessionChangeKey, onChange);
  };
}

export class ApiError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export async function request(path: string, options?: RequestInit) {
  const revision = viewRevision;
  const headers = new Headers(options?.headers);
  if (viewVersion) headers.set('x-nour-session-version', viewVersion);
  const response = await fetch(path, { ...options, headers });
  const body = response.status === 204 ? undefined : await response.json();
  if (revision !== viewRevision) throw new DOMException('The demo session changed.', 'AbortError');
  if (response.status === 204) return;
  if (viewVersion && (response.status === 401 || body.code === 'SESSION_CHANGED')) {
    window.dispatchEvent(new Event(sessionChangeKey));
  }
  if (!response.ok) throw new ApiError(response.status, body.error ?? 'Something went wrong. Please try again.');
  return body;
}

export async function loadHome(signal?: AbortSignal) {
  return homeResponse.parse(await request('/api/spending/summary', { signal }));
}

export function sendJson(path: string, method: 'POST' | 'PATCH', body: object, signal?: AbortSignal) {
  return request(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
}

export function errorMessage(error: unknown, defaultMessage: string) {
  return error instanceof ApiError ? error.message : defaultMessage;
}

export function useRead<T>(path: string) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: T; error?: string }>();
  const key = `${attempt}:${path}`;

  useEffect(() => {
    const controller = new AbortController();
    request(path, { signal: controller.signal }).then((data: T) => {
      if (!controller.signal.aborted) setResult({ key, data });
    }).catch((error) => {
      if (!controller.signal.aborted) setResult({ key, error: errorMessage(error, 'Couldn’t load this view. Please try again.') });
    });
    return () => controller.abort();
  }, [path, key]);

  return { ...(result?.key === key ? result : {}), reload: () => setAttempt((previous) => previous + 1) };
}
