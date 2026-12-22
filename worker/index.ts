/**
 * Cloudflare Worker — RBAC Session & API Authorization Layer
 * -----------------------------------------------------------------------------
 * Protects all Al-Dar Luxury Real Estate backend endpoints using HMAC-SHA256
 * signed session tokens encoding `{ operatorId, role, iat, exp }`.
 *
 * Strictly returns `403 Forbidden` to any non-owner role attempting to access:
 *   - Settings & Permissions   (/api/settings/*)
 *   - Team & Access            (/api/team/*)
 *   - White-Label Identity     (/api/branding/*)
 *   - Dynamic Field Builder    (/api/fields/*)
 *   - Storage & Backup         (/api/storage/*, /api/backup/*)
 *
 * Also enforces per-role access for operational routes:
 *   - /api/dashboard   -> owner, manager
 *   - /api/properties  -> owner, agent
 *   - /api/clients     -> owner, agent
 *   - /api/contracts   -> owner, manager, agent
 *   - /api/payments    -> owner, accountant
 * -----------------------------------------------------------------------------
 */

export type OperatorRole = 'owner' | 'manager' | 'agent' | 'accountant';

export interface WorkerOperator {
  id: string;
  name: string;
  title: string;
  role: OperatorRole;
  pin: string;
  active: boolean;
}

export interface SessionPayload {
  operatorId: string;
  role: OperatorRole;
  iat: number;
  exp: number;
}

export interface Env {
  SESSION_SECRET: string;
  ALLOWED_ORIGIN?: string;
  /** Optional JSON array overriding default operators */
  OPERATORS_JSON?: string;
  /** Optional Cloudflare Static Assets binding */
  ASSETS?: {fetch: (request: Request) => Promise<Response>};
}

const COOKIE_NAME = 'aldar_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

const DEFAULT_OPERATORS: WorkerOperator[] = [
  {
    id: 'op-owner',
    name: 'أحمد الشاذلي',
    title: 'المؤسس والمدير العام',
    role: 'owner',
    pin: '1000',
    active: true,
  },
  {
    id: 'op-manager',
    name: 'منى عبدالرحمن',
    title: 'مديرة العمليات العقارية',
    role: 'manager',
    pin: '2000',
    active: true,
  },
  {
    id: 'op-agent',
    name: 'كريم مصطفى',
    title: 'مستشار مبيعات أول',
    role: 'agent',
    pin: '3000',
    active: true,
  },
  {
    id: 'op-accountant',
    name: 'هبة سليمان',
    title: 'رئيسة الحسابات والتحصيل',
    role: 'accountant',
    pin: '4000',
    active: true,
  },
];

const OWNER_ONLY_PREFIXES = [
  '/api/settings',
  '/api/team',
  '/api/branding',
  '/api/fields',
  '/api/storage',
  '/api/backup',
];

const ROUTE_ALLOWED_ROLES: Array<{prefix: string; roles: OperatorRole[]}> = [
  {prefix: '/api/settings', roles: ['owner']},
  {prefix: '/api/team', roles: ['owner']},
  {prefix: '/api/branding', roles: ['owner']},
  {prefix: '/api/fields', roles: ['owner']},
  {prefix: '/api/storage', roles: ['owner']},
  {prefix: '/api/backup', roles: ['owner']},
  {prefix: '/api/dashboard', roles: ['owner', 'manager']},
  {prefix: '/api/properties', roles: ['owner', 'agent']},
  {prefix: '/api/clients', roles: ['owner', 'agent']},
  {prefix: '/api/contracts', roles: ['owner', 'manager', 'agent']},
  {prefix: '/api/payments', roles: ['owner', 'accountant']},
];

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    {name: 'HMAC', hash: 'SHA-256'},
    false,
    ['sign', 'verify'],
  );
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function signToken(
  payload: SessionPayload,
  secret: string,
): Promise<string> {
  const enc = new TextEncoder();
  const body = base64UrlEncode(enc.encode(JSON.stringify(payload)));
  const key = await importHmacKey(secret);
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(body));
  const sig = base64UrlEncode(new Uint8Array(sigBuf));
  return `${body}.${sig}`;
}

async function verifyToken(
  token: string,
  secret: string,
): Promise<SessionPayload | null> {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;

  try {
    const enc = new TextEncoder();
    const key = await importHmacKey(secret);
    const expectedBuf = await crypto.subtle.sign('HMAC', key, enc.encode(body));
    const expected = new Uint8Array(expectedBuf);
    const provided = base64UrlDecode(sig);
    if (!timingSafeEqual(expected, provided)) return null;

    const payload = JSON.parse(
      new TextDecoder().decode(base64UrlDecode(body)),
    ) as SessionPayload;

    if (
      !payload.operatorId ||
      !payload.role ||
      !payload.exp ||
      payload.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function extractToken(request: Request): string | null {
  const auth = request.headers.get('Authorization');
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim() || null;
  }
  const cookieHeader = request.headers.get('Cookie');
  if (!cookieHeader) return null;
  const cookies = cookieHeader.split(';');
  for (const part of cookies) {
    const [k, ...rest] = part.trim().split('=');
    if (k === COOKIE_NAME) {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
}

function getOperators(env: Env): WorkerOperator[] {
  if (!env.OPERATORS_JSON) return DEFAULT_OPERATORS;
  try {
    const parsed = JSON.parse(env.OPERATORS_JSON) as WorkerOperator[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : DEFAULT_OPERATORS;
  } catch {
    return DEFAULT_OPERATORS;
  }
}

function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin') || '';
  const allowed = env.ALLOWED_ORIGIN || origin || '*';
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    Vary: 'Origin',
  };
}

function jsonResponse(
  body: unknown,
  status: number,
  request: Request,
  env: Env,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders(request, env),
      ...extraHeaders,
    },
  });
}

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function getRequiredRolesForPath(pathname: string): OperatorRole[] | null {
  for (const rule of ROUTE_ALLOWED_ROLES) {
    if (matchesPrefix(pathname, rule.prefix)) {
      return rule.roles;
    }
  }
  return null;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const {pathname} = url;

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(request, env),
      });
    }

    const secret = env.SESSION_SECRET || '';

    // Auth: Sign in strictly via PIN
    if (pathname === '/api/auth/pin' && request.method === 'POST') {
      if (!secret) {
        return jsonResponse(
          {error: 'لم يتم إعداد SESSION_SECRET على الخادم.'},
          500,
          request,
          env,
        );
      }

      let body: {pin?: string} = {};
      try {
        body = (await request.json()) as {pin?: string};
      } catch {
        return jsonResponse({error: 'صيغة الطلب غير صالحة.'}, 400, request, env);
      }

      const pin = String(body.pin ?? '').trim();
      if (!pin) {
        return jsonResponse({error: 'يرجى إدخال رمز الدخول PIN.'}, 400, request, env);
      }

      const operator = getOperators(env).find((o) => o.pin === pin);
      if (!operator) {
        return jsonResponse({error: 'رمز الدخول غير صحيح.'}, 401, request, env);
      }
      if (!operator.active) {
        return jsonResponse(
          {error: 'هذا الحساب موقوف حالياً، تواصل مع المالك.'},
          403,
          request,
          env,
        );
      }

      const nowSec = Math.floor(Date.now() / 1000);
      const expSec = nowSec + SESSION_TTL_SECONDS;
      const token = await signToken(
        {
          operatorId: operator.id,
          role: operator.role,
          iat: nowSec,
          exp: expSec,
        },
        secret,
      );

      const cookie = `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=${SESSION_TTL_SECONDS}`;

      return jsonResponse(
        {
          token,
          operatorId: operator.id,
          role: operator.role,
          name: operator.name,
          title: operator.title,
          expiresAt: expSec * 1000,
        },
        200,
        request,
        env,
        {'Set-Cookie': cookie},
      );
    }

    // Auth: Logout
    if (pathname === '/api/auth/logout' && request.method === 'POST') {
      const clearCookie = `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=0`;
      return jsonResponse({ok: true}, 200, request, env, {
        'Set-Cookie': clearCookie,
      });
    }

    // All other /api/* routes require a verified session token
    if (pathname.startsWith('/api/')) {
      if (!secret) {
        return jsonResponse(
          {error: 'لم يتم إعداد SESSION_SECRET على الخادم.'},
          500,
          request,
          env,
        );
      }

      const token = extractToken(request);
      if (!token) {
        return jsonResponse(
          {error: 'يجب تسجيل الدخول برمز PIN أولاً.', code: 'UNAUTHORIZED'},
          401,
          request,
          env,
        );
      }

      const session = await verifyToken(token, secret);
      if (!session) {
        return jsonResponse(
          {error: 'الجلسة غير صالحة أو منتهية الصلاحية.', code: 'INVALID_SESSION'},
          401,
          request,
          env,
        );
      }

      // Current session introspection
      if (pathname === '/api/auth/me' && request.method === 'GET') {
        return jsonResponse(
          {operatorId: session.operatorId, role: session.role},
          200,
          request,
          env,
        );
      }

      // Strict Owner-Only Enforcement (403 Forbidden for any non-owner)
      const isOwnerOnlyRoute = OWNER_ONLY_PREFIXES.some((prefix) =>
        matchesPrefix(pathname, prefix),
      );
      if (isOwnerOnlyRoute && session.role !== 'owner') {
        return jsonResponse(
          {
            error: 'غير مصرح لك بالوصول إلى هذا المسار — مقتصر على المالك والمدير العام.',
            code: 'FORBIDDEN',
            operatorId: session.operatorId,
            role: session.role,
            requiredRole: 'owner',
          },
          403,
          request,
          env,
        );
      }

      // Operational Route Role Guard (403 Forbidden when outside role scope)
      const requiredRoles = getRequiredRolesForPath(pathname);
      if (requiredRoles && !requiredRoles.includes(session.role)) {
        return jsonResponse(
          {
            error: 'غير مصرح لك بالوصول إلى هذا القسم وفق صلاحيات حسابك.',
            code: 'FORBIDDEN',
            operatorId: session.operatorId,
            role: session.role,
            requiredRoles,
          },
          403,
          request,
          env,
        );
      }

      // Authorized response envelope for verified routes
      return jsonResponse(
        {
          ok: true,
          path: pathname,
          method: request.method,
          operatorId: session.operatorId,
          role: session.role,
        },
        200,
        request,
        env,
      );
    }

    // Serve SPA static assets when bound via Cloudflare Workers Static Assets
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Al-Dar API Worker Active', {
      status: 200,
      headers: {'Content-Type': 'text/plain; charset=utf-8'},
    });
  },
};
