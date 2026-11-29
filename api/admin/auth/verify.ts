import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

function sendJson(res: ServerResponse, statusCode: number, body: Record<string, unknown>) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function getSessionSecret(): string | null {
  const explicit = (process.env.ADMIN_SESSION_SECRET || '').trim();
  if (explicit) return explicit;
  const envPassword = (process.env.ADMIN_PASSWORD || '').trim();
  if (!envPassword) return null;
  return crypto
    .createHmac('sha256', 'zeenkart-admin-session-key-v1')
    .update(envPassword)
    .digest('hex');
}

export default function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    sendJson(res, 405, { valid: false, error: 'Method not allowed.' });
    return;
  }

  const signingKey = getSessionSecret();
  if (!signingKey) {
    sendJson(res, 401, { valid: false, error: 'Admin session invalid.' });
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    sendJson(res, 401, { valid: false, error: 'Missing Admin Bearer token.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token || token.length > 1024) {
    sendJson(res, 401, { valid: false, error: 'Invalid Admin session token.' });
    return;
  }

  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    sendJson(res, 401, { valid: false, error: 'Malformed Admin session token.' });
    return;
  }

  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', signingKey)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    sendJson(res, 401, { valid: false, error: 'Invalid Admin session signature.' });
    return;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as {
      sub?: string;
      role?: string;
      exp?: number;
    };
    if (
      decoded.role !== 'admin_portal' ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.exp !== 'number' ||
      Date.now() >= decoded.exp
    ) {
      sendJson(res, 401, { valid: false, error: 'Admin session expired.' });
      return;
    }

    sendJson(res, 200, {
      valid: true,
      userId: decoded.sub,
      expiresAt: decoded.exp,
    });
  } catch {
    sendJson(res, 401, { valid: false, error: 'Invalid Admin session payload.' });
  }
}
