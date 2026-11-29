import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

const DEFAULT_ADMIN_USER_ID = 'zeenkart_admin';
const ADMIN_TOKEN_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const ADMIN_RATE_LIMIT_MAX = 10;
const ADMIN_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

const adminLoginAttempts = new Map<string, { count: number; resetAt: number }>();

type VercelRequest = IncomingMessage & { body?: unknown };

function sendJson(res: ServerResponse, statusCode: number, body: Record<string, unknown>) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function getClientIp(req: IncomingMessage): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  if (Array.isArray(fwd) && fwd[0]) {
    return fwd[0].split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = adminLoginAttempts.get(ip);
  if (!entry || now >= entry.resetAt) {
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= ADMIN_RATE_LIMIT_MAX) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

function recordFailedAttempt(ip: string): void {
  const now = Date.now();
  const entry = adminLoginAttempts.get(ip);
  if (!entry || now >= entry.resetAt) {
    adminLoginAttempts.set(ip, { count: 1, resetAt: now + ADMIN_RATE_LIMIT_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function timingSafeTextEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function getSessionSecret(envPassword: string): string {
  const explicit = (process.env.ADMIN_SESSION_SECRET || '').trim();
  if (explicit) return explicit;
  return crypto
    .createHmac('sha256', 'zeenkart-admin-session-key-v1')
    .update(envPassword)
    .digest('hex');
}

function issueToken(userId: string, signingKey: string): { token: string; expiresAt: number } {
  const now = Date.now();
  const expiresAt = now + ADMIN_TOKEN_TTL_MS;
  const payload = {
    sub: userId,
    role: 'admin_portal',
    iat: now,
    exp: expiresAt,
    jti: crypto.randomBytes(16).toString('hex'),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', signingKey)
    .update(payloadB64)
    .digest('base64url');
  return { token: `${payloadB64}.${sigB64}`, expiresAt };
}

async function readJsonBody(req: VercelRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      const parsed = JSON.parse(req.body);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk: Buffer | string) => {
      if (raw.length < 16384) {
        raw += chunk.toString();
      }
    });
    req.on('end', () => {
      try {
        const parsed = raw.trim() ? JSON.parse(raw) : {};
        resolve(parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

export default async function handler(req: VercelRequest, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  const ip = getClientIp(req);
  const rate = checkRateLimit(ip);
  if (!rate.allowed) {
    sendJson(res, 429, {
      error: `Too many failed attempts. Try again in ${Math.max(1, Math.ceil(rate.retryAfterSec / 60))} minute(s).`,
    });
    return;
  }

  const envPassword = (process.env.ADMIN_PASSWORD || '').trim();
  const envUserId = (process.env.ADMIN_USER_ID || DEFAULT_ADMIN_USER_ID).trim() || DEFAULT_ADMIN_USER_ID;

  if (!envPassword) {
    sendJson(res, 503, {
      error: 'Admin login is not configured on this server yet. Please set ADMIN_USER_ID and ADMIN_PASSWORD in your deployment environment variables.',
    });
    return;
  }

  const body = await readJsonBody(req);
  const rawUserId = typeof body.userId === 'string' ? body.userId.trim() : '';
  const rawPassword = typeof body.password === 'string' ? body.password : '';

  if (!rawUserId || !rawPassword || rawUserId.length > 100 || rawPassword.length > 128) {
    recordFailedAttempt(ip);
    sendJson(res, 401, { error: 'Invalid Admin User ID or Password.' });
    return;
  }

  const userIdOk = timingSafeTextEqual(rawUserId.toLowerCase(), envUserId.toLowerCase());
  const passwordOk = timingSafeTextEqual(rawPassword, envPassword);

  if (!userIdOk || !passwordOk) {
    recordFailedAttempt(ip);
    sendJson(res, 401, { error: 'Invalid Admin User ID or Password.' });
    return;
  }

  adminLoginAttempts.delete(ip);
  const session = issueToken(envUserId, getSessionSecret(envPassword));
  sendJson(res, 200, {
    token: session.token,
    userId: envUserId,
    expiresAt: session.expiresAt,
  });
}
