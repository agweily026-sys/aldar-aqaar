import {OperatorRole} from '../types';

export interface AuthSession {
  token: string;
  operatorId: string;
  role: OperatorRole;
  issuedAt: number;
  expiresAt: number;
}

export const SESSION_STORAGE_KEY = 'aldar_auth_session_v2';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

const WORKER_API_URL =
  (import.meta.env.VITE_WORKER_API_URL as string | undefined)?.replace(/\/+$/, '') ??
  '';

export function isWorkerConfigured(): boolean {
  return Boolean(WORKER_API_URL);
}

/**
 * Generates a structured local session token for client-side preview mode.
 * When deployed behind Cloudflare Worker, the Worker signs this payload using
 * HMAC-SHA256 with `env.SESSION_SECRET` and verifies it on every request.
 */
export function createLocalSession(
  operatorId: string,
  role: OperatorRole,
): AuthSession {
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;
  const payload = btoa(
    JSON.stringify({
      operatorId,
      role,
      iat: Math.floor(now / 1000),
      exp: Math.floor(expiresAt / 1000),
      nonce: Math.random().toString(36).slice(2, 10),
    }),
  )
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  return {
    token: `local.${payload}.preview`,
    operatorId,
    role,
    issuedAt: now,
    expiresAt,
  };
}

export function loadStoredSession(): AuthSession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (
      !parsed ||
      !parsed.token ||
      !parsed.operatorId ||
      !parsed.role ||
      !parsed.expiresAt ||
      parsed.expiresAt < Date.now()
    ) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredSession(session: AuthSession): void {
  try {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage write errors in restricted browsing modes
  }
}

export function clearStoredSession(): void {
  try {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Authenticated fetch wrapper targeting Cloudflare Worker API routes.
 * Automatically sends the operator session Bearer token and credentials.
 */
export async function workerFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const session = loadStoredSession();
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (session?.token) {
    headers.set('Authorization', `Bearer ${session.token}`);
  }
  const url = path.startsWith('http') ? path : `${WORKER_API_URL}${path}`;
  return fetch(url, {
    ...init,
    headers,
    credentials: 'include',
  });
}

export async function loginViaWorker(
  pin: string,
): Promise<{ok: boolean; session?: AuthSession; error?: string}> {
  if (!isWorkerConfigured()) {
    return {ok: false, error: 'WORKER_NOT_CONFIGURED'};
  }
  try {
    const res = await fetch(`${WORKER_API_URL}/api/auth/pin`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      credentials: 'include',
      body: JSON.stringify({pin}),
    });
    const data = (await res.json()) as {
      token?: string;
      operatorId?: string;
      role?: OperatorRole;
      expiresAt?: number;
      error?: string;
    };
    if (!res.ok || !data.token || !data.operatorId || !data.role) {
      return {
        ok: false,
        error: data.error || 'رمز الدخول غير صحيح.',
      };
    }
    const now = Date.now();
    return {
      ok: true,
      session: {
        token: data.token,
        operatorId: data.operatorId,
        role: data.role,
        issuedAt: now,
        expiresAt: data.expiresAt ?? now + SESSION_TTL_MS,
      },
    };
  } catch {
    return {ok: false, error: 'تعذر الاتصال بخادم التحقق.'};
  }
}

export async function logoutViaWorker(): Promise<void> {
  if (!isWorkerConfigured()) return;
  try {
    await workerFetch('/api/auth/logout', {method: 'POST'});
  } catch {
    // Best-effort server logout
  }
}
