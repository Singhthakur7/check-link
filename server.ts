import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = 3000;
const ROOT_DIR = process.cwd();
const BOOTSTRAPPED_ADMIN_EMAIL = 'shriyanshsingh7581@gmail.com';

// --- Secure Admin Portal User ID & Password Authentication ---
// Session signing key uses env secret or an ephemeral in-memory random 32-byte key (never written to disk)
const ADMIN_SESSION_SECRET =
  (process.env.ADMIN_SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');
const ADMIN_TOKEN_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const ADMIN_USER_ID_REGEX = /^[a-zA-Z0-9._@-]{3,40}$/;

interface ClaimedAdminCredential {
  userId: string;
  salt: string;
  hashHex: string;
  claimedAt: number;
}

// One-time claimed fallback credential in server memory (always overridden if process.env.ADMIN_PASSWORD is set)
let claimedAdminCredential: ClaimedAdminCredential | null = null;
const revokedAdminTokenJtis = new Map<string, number>();

// Per-IP rate limiter for admin login attempts
const adminLoginAttempts = new Map<string, { count: number; resetAt: number }>();
const ADMIN_RATE_LIMIT_MAX = 10;
const ADMIN_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

function getClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function checkAdminLoginRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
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

function recordFailedAdminLogin(ip: string): void {
  const now = Date.now();
  const entry = adminLoginAttempts.get(ip);
  if (!entry || now >= entry.resetAt) {
    adminLoginAttempts.set(ip, { count: 1, resetAt: now + ADMIN_RATE_LIMIT_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearAdminLoginRateLimit(ip: string): void {
  adminLoginAttempts.delete(ip);
}

function getEnvAdminCredentials(): { userId: string; password: string } | null {
  const envPassword = (process.env.ADMIN_PASSWORD || '').trim();
  if (!envPassword) return null;
  const envUserId = (process.env.ADMIN_USER_ID || 'admin').trim();
  return { userId: envUserId || 'admin', password: envPassword };
}

function timingSafeTextEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function hashAdminPassword(password: string, saltHex?: string): Promise<{ salt: string; hashHex: string }> {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve({ salt, hashHex: derivedKey.toString('hex') });
    });
  });
}

async function verifyScryptPassword(password: string, salt: string, storedHashHex: string): Promise<boolean> {
  const { hashHex } = await hashAdminPassword(password, salt);
  const derivedBuf = Buffer.from(hashHex, 'hex');
  const storedBuf = Buffer.from(storedHashHex, 'hex');
  if (derivedBuf.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, storedBuf);
}

function issueAdminPortalToken(userId: string): { token: string; expiresAt: number } {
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
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return { token: `${payloadB64}.${sigB64}`, expiresAt };
}

function verifyAdminPortalToken(token: string): { userId: string; expiresAt: number; jti: string } | null {
  if (!token || token.length > 1024) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as {
      sub?: string;
      role?: string;
      exp?: number;
      jti?: string;
    };
    if (
      decoded.role !== 'admin_portal' ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.exp !== 'number' ||
      typeof decoded.jti !== 'string'
    ) {
      return null;
    }
    if (Date.now() >= decoded.exp) return null;
    if (revokedAdminTokenJtis.has(decoded.jti)) return null;
    return { userId: decoded.sub, expiresAt: decoded.exp, jti: decoded.jti };
  } catch {
    return null;
  }
}

function pruneRevokedAdminTokens(): void {
  const now = Date.now();
  for (const [jti, exp] of revokedAdminTokenJtis.entries()) {
    if (now >= exp) {
      revokedAdminTokenJtis.delete(jti);
    }
  }
}

interface FirebaseWebConfig {
  apiKey?: string;
  projectId?: string;
}

function loadFirebaseWebConfig(): FirebaseWebConfig {
  try {
    const configPath = path.resolve(ROOT_DIR, 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      return JSON.parse(fs.readFileSync(configPath, 'utf-8')) as FirebaseWebConfig;
    }
  } catch {
    // Fallback if config not readable
  }
  return {};
}

async function verifyFirebaseIdToken(
  idToken: string
): Promise<{ uid: string; email: string; emailVerified: boolean; phoneNumber: string } | null> {
  const fbConfig = loadFirebaseWebConfig();
  if (!fbConfig.apiKey || !idToken || idToken.length > 4096) {
    return null;
  }

  try {
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(fbConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!response.ok) return null;
    const data = (await response.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
        phoneNumber?: string;
      }>;
    };
    const user = data.users?.[0];
    if (!user?.localId) return null;
    return {
      uid: user.localId,
      email: user.email || '',
      emailVerified: Boolean(user.emailVerified),
      phoneNumber: user.phoneNumber || '',
    };
  } catch {
    return null;
  }
}

async function requireAuthenticatedUser(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const verified = await verifyFirebaseIdToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Invalid or expired user session. Please sign in again.' });
    return;
  }
  res.locals.user = verified;
  next();
}

async function requireVerifiedAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing authentication token' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const verified = await verifyFirebaseIdToken(token);
  if (!verified || !verified.emailVerified) {
    res.status(403).json({ error: 'Verified admin session required' });
    return;
  }
  const allowedAdmins = new Set(
    [
      BOOTSTRAPPED_ADMIN_EMAIL,
      ...(process.env.ADMIN_EMAILS ? process.env.ADMIN_EMAILS.split(',') : []),
    ]
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
  );
  if (!allowedAdmins.has(verified.email.toLowerCase())) {
    res.status(403).json({ error: 'Admin privileges required for media signing operations' });
    return;
  }
  res.locals.user = verified;
  next();
}

function getIndianPinCodeDeliveryInfo(pin: string) {
  if (!/^[1-9][0-9]{5}$/.test(pin)) {
    return { serviceable: false, message: 'Enter a valid 6-digit Indian PIN code.' };
  }

  const firstTwo = Number(pin.slice(0, 2));
  const metroPrefixes = new Set([11, 12, 20, 40, 41, 50, 56, 60, 70]);
  const tier1Prefixes = new Set([13, 14, 16, 22, 24, 30, 38, 39, 45, 46, 52, 53, 62, 64, 68, 75, 80]);

  let minDays = 4;
  let maxDays = 6;
  let zone = 'Standard Pan-India Delivery';
  let codAvailable = true;

  if (metroPrefixes.has(firstTwo)) {
    minDays = 1;
    maxDays = 3;
    zone = 'Express Metro Delivery';
  } else if (tier1Prefixes.has(firstTwo)) {
    minDays = 2;
    maxDays = 4;
    zone = 'Priority City Delivery';
  } else if (firstTwo >= 78 && firstTwo <= 79) {
    minDays = 5;
    maxDays = 7;
    zone = 'North-East Surface & Air Dispatch';
  }

  const etaStart = new Date();
  etaStart.setDate(etaStart.getDate() + minDays);
  const etaEnd = new Date();
  etaEnd.setDate(etaEnd.getDate() + maxDays);

  const fmt = (d: Date) =>
    d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

  return {
    serviceable: true,
    pinCode: pin,
    zone,
    codAvailable,
    estimatedRange: `${fmt(etaStart)} – ${fmt(etaEnd)}`,
    minDays,
    maxDays,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Admin Portal Auth Status (never exposes userId, passwords, or hashes)
  app.get('/api/admin/auth/status', (_req, res) => {
    const envCreds = getEnvAdminCredentials();
    if (envCreds) {
      res.json({ configured: true, mode: 'env' });
      return;
    }
    if (claimedAdminCredential) {
      res.json({ configured: true, mode: 'claimed' });
      return;
    }
    res.json({ configured: false, mode: 'unconfigured' });
  });

  // One-Time First-Run Admin Portal Setup (locks permanently once claimed or when env secrets are set)
  app.post('/api/admin/auth/setup', async (req, res) => {
    if (getEnvAdminCredentials()) {
      res.status(403).json({
        error: 'Admin credentials are already configured via server environment secrets.',
      });
      return;
    }
    if (claimedAdminCredential) {
      res.status(403).json({
        error: 'Admin credentials have already been claimed. Please sign in with your User ID & Password.',
      });
      return;
    }

    const rawUserId = typeof req.body?.userId === 'string' ? req.body.userId.trim() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!ADMIN_USER_ID_REGEX.test(rawUserId)) {
      res.status(400).json({
        error: 'Admin User ID must be 3–40 characters (letters, numbers, ., _, @, or -).',
      });
      return;
    }
    if (rawPassword.length < 8 || rawPassword.length > 128) {
      res.status(400).json({
        error: 'Admin Password must be between 8 and 128 characters long.',
      });
      return;
    }

    try {
      const { salt, hashHex } = await hashAdminPassword(rawPassword);
      // Re-check atomically after async scrypt to prevent race condition
      if (getEnvAdminCredentials() || claimedAdminCredential) {
        res.status(403).json({
          error: 'Admin credentials were already configured. Please sign in instead.',
        });
        return;
      }
      claimedAdminCredential = {
        userId: rawUserId,
        salt,
        hashHex,
        claimedAt: Date.now(),
      };
      const session = issueAdminPortalToken(rawUserId);
      res.status(201).json({
        token: session.token,
        userId: rawUserId,
        expiresAt: session.expiresAt,
        mode: 'claimed',
      });
    } catch {
      res.status(500).json({ error: 'Unable to initialize admin credentials.' });
    }
  });

  // Server-Verified Admin Portal Login (User ID & Password)
  app.post('/api/admin/auth/login', async (req, res) => {
    const ip = getClientIp(req);
    const rate = checkAdminLoginRateLimit(ip);
    if (!rate.allowed) {
      res.status(429).json({
        error: `Too many failed attempts. Try again in ${Math.max(1, Math.ceil(rate.retryAfterSec / 60))} minute(s).`,
      });
      return;
    }

    const envCreds = getEnvAdminCredentials();
    if (!envCreds && !claimedAdminCredential) {
      res.status(409).json({
        error: 'Admin User ID and Password are not set up yet. Complete first-time setup first.',
      });
      return;
    }

    const rawUserId = typeof req.body?.userId === 'string' ? req.body.userId.trim() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!rawUserId || !rawPassword || rawUserId.length > 100 || rawPassword.length > 128) {
      recordFailedAdminLogin(ip);
      res.status(401).json({ error: 'Invalid Admin User ID or Password.' });
      return;
    }

    try {
      let authenticatedUserId: string | null = null;

      if (envCreds) {
        // Configured environment credentials ALWAYS override any claimed fallback hash
        const userIdOk = timingSafeTextEqual(rawUserId.toLowerCase(), envCreds.userId.toLowerCase());
        const passwordOk = timingSafeTextEqual(rawPassword, envCreds.password);
        if (userIdOk && passwordOk) {
          authenticatedUserId = envCreds.userId;
        }
      } else if (claimedAdminCredential) {
        const userIdOk = timingSafeTextEqual(
          rawUserId.toLowerCase(),
          claimedAdminCredential.userId.toLowerCase()
        );
        const passwordOk = await verifyScryptPassword(
          rawPassword,
          claimedAdminCredential.salt,
          claimedAdminCredential.hashHex
        );
        if (userIdOk && passwordOk) {
          authenticatedUserId = claimedAdminCredential.userId;
        }
      }

      if (!authenticatedUserId) {
        recordFailedAdminLogin(ip);
        res.status(401).json({ error: 'Invalid Admin User ID or Password.' });
        return;
      }

      clearAdminLoginRateLimit(ip);
      const session = issueAdminPortalToken(authenticatedUserId);
      res.json({
        token: session.token,
        userId: authenticatedUserId,
        expiresAt: session.expiresAt,
        mode: envCreds ? 'env' : 'claimed',
      });
    } catch {
      res.status(500).json({ error: 'Admin authentication failed. Please try again.' });
    }
  });

  // Verify Active Admin Portal Bearer Token
  app.get('/api/admin/auth/verify', (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ valid: false, error: 'Missing Admin Bearer token.' });
      return;
    }
    const token = authHeader.slice(7).trim();
    const verified = verifyAdminPortalToken(token);
    if (!verified) {
      res.status(401).json({ valid: false, error: 'Admin session expired or invalid.' });
      return;
    }
    res.json({
      valid: true,
      userId: verified.userId,
      expiresAt: verified.expiresAt,
    });
  });

  // Logout & Revoke Admin Portal Bearer Token
  app.post('/api/admin/auth/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const verified = verifyAdminPortalToken(token);
      if (verified) {
        pruneRevokedAdminTokens();
        revokedAdminTokenJtis.set(verified.jti, verified.expiresAt);
      }
    }
    res.json({ ok: true });
  });

  // PIN code serviceability API
  app.get('/api/pincode/:pin', (req, res) => {
    const pin = String(req.params.pin || '').trim();
    const info = getIndianPinCodeDeliveryInfo(pin);
    if (!info.serviceable) {
      res.status(400).json(info);
      return;
    }
    res.json(info);
  });

  // Cloudinary config status (exposes only non-secret fields)
  app.get('/api/cloudinary/status', (_req, res) => {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.VITE_CLOUDINARY_CLOUD_NAME || '';
    const hasApiKey = Boolean(process.env.CLOUDINARY_API_KEY);
    const hasApiSecret = Boolean(process.env.CLOUDINARY_API_SECRET);
    const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET || process.env.VITE_CLOUDINARY_UPLOAD_PRESET || '';

    res.json({
      configured: Boolean(cloudName && ((hasApiKey && hasApiSecret) || uploadPreset)),
      signedUploadReady: Boolean(cloudName && hasApiKey && hasApiSecret),
      unsignedPresetReady: Boolean(cloudName && uploadPreset),
      cloudName,
      uploadPreset,
    });
  });

  // Secure Server-Side Cloudinary Upload Signature Endpoint
  app.post('/api/cloudinary/sign', requireVerifiedAdmin, (req, res) => {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME || '';
    const apiKey = process.env.CLOUDINARY_API_KEY || '';
    const apiSecret = process.env.CLOUDINARY_API_SECRET || '';

    if (!cloudName || !apiKey || !apiSecret) {
      res.status(503).json({
        error: 'Cloudinary signed upload credentials (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are not configured on the server.',
      });
      return;
    }

    const rawFolder = typeof req.body?.folder === 'string' ? req.body.folder : 'krona-store/products';
    const safeFolder = rawFolder.replace(/[^a-zA-Z0-9/_-]/g, '').slice(0, 80) || 'krona-store/products';
    const timestamp = Math.floor(Date.now() / 1000);

    const paramsToSign: Record<string, string | number> = {
      folder: safeFolder,
      timestamp,
    };

    const sortedKeys = Object.keys(paramsToSign).sort();
    const signatureBase = sortedKeys.map((k) => `${k}=${paramsToSign[k]}`).join('&') + apiSecret;
    const signature = crypto.createHash('sha1').update(signatureBase).digest('hex');

    res.json({
      cloudName,
      apiKey,
      timestamp,
      folder: safeFolder,
      signature,
    });
  });

  // Authenticated Server-Side Cloudinary Delete Endpoint
  app.post('/api/cloudinary/delete', requireVerifiedAdmin, async (req, res) => {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME || '';
    const apiKey = process.env.CLOUDINARY_API_KEY || '';
    const apiSecret = process.env.CLOUDINARY_API_SECRET || '';
    const publicId = typeof req.body?.publicId === 'string' ? req.body.publicId.trim() : '';

    if (!publicId || !/^[a-zA-Z0-9/_-]+$/.test(publicId) || publicId.length > 200) {
      res.status(400).json({ error: 'Invalid Cloudinary publicId' });
      return;
    }

    if (!cloudName || !apiKey || !apiSecret) {
      res.status(503).json({ error: 'Cloudinary server credentials not configured' });
      return;
    }

    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const signatureBase = `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
      const signature = crypto.createHash('sha1').update(signatureBase).digest('hex');

      const form = new URLSearchParams();
      form.append('public_id', publicId);
      form.append('api_key', apiKey);
      form.append('timestamp', String(timestamp));
      form.append('signature', signature);

      const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`, {
        method: 'POST',
        body: form,
      });
      const result = await response.json();
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Cloudinary delete failed' });
    }
  });

  // Razorpay Configuration Status (Exposes only whether server keys are configured and the public keyId)
  app.get('/api/razorpay/config', (_req, res) => {
    const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
    const configured = Boolean(keyId && keySecret);
    res.json({
      configured,
      keyId: configured ? keyId : '',
    });
  });

  // Authenticated Server-Side Razorpay Order Creation
  app.post('/api/razorpay/create-order', requireAuthenticatedUser, async (req, res) => {
    const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();

    if (!keyId || !keySecret) {
      res.status(503).json({
        error:
          'Razorpay credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured in server environment secrets.',
      });
      return;
    }

    const rawAmount = Number(req.body?.amountInRupees);
    if (!Number.isFinite(rawAmount) || rawAmount < 1 || rawAmount > 500000) {
      res.status(400).json({ error: 'Invalid order amount for Razorpay payment.' });
      return;
    }

    const amountInPaise = Math.round(rawAmount * 100);
    const rawReceipt =
      typeof req.body?.receipt === 'string' ? req.body.receipt.trim() : `zk_${Date.now()}`;
    const safeReceipt = rawReceipt.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || `zk_${Date.now()}`;
    const verifiedUser = res.locals.user as { uid: string };

    try {
      const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpResponse = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${basicAuth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountInPaise,
          currency: 'INR',
          receipt: safeReceipt,
          notes: {
            platform: 'Zeenkart',
            userId: verifiedUser.uid,
          },
        }),
      });

      const rzpData = (await rzpResponse.json()) as {
        id?: string;
        amount?: number;
        currency?: string;
        error?: { description?: string };
      };

      if (!rzpResponse.ok || !rzpData.id) {
        res.status(502).json({
          error:
            rzpData.error?.description ||
            'Unable to initialize Razorpay order. Please check your Razorpay account status.',
        });
        return;
      }

      res.json({
        orderId: rzpData.id,
        amount: rzpData.amount ?? amountInPaise,
        currency: rzpData.currency ?? 'INR',
        keyId,
      });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to connect to Razorpay API.',
      });
    }
  });

  // Authenticated Server-Side Razorpay HMAC-SHA256 Payment Signature Verification
  app.post('/api/razorpay/verify-payment', requireAuthenticatedUser, (req, res) => {
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
    if (!keySecret) {
      res.status(503).json({
        error: 'RAZORPAY_KEY_SECRET is not configured on the server.',
      });
      return;
    }

    const razorpayOrderId =
      typeof req.body?.razorpay_order_id === 'string' ? req.body.razorpay_order_id.trim() : '';
    const razorpayPaymentId =
      typeof req.body?.razorpay_payment_id === 'string' ? req.body.razorpay_payment_id.trim() : '';
    const razorpaySignature =
      typeof req.body?.razorpay_signature === 'string' ? req.body.razorpay_signature.trim() : '';

    if (
      !/^order_[a-zA-Z0-9]+$/.test(razorpayOrderId) ||
      !/^pay_[a-zA-Z0-9]+$/.test(razorpayPaymentId) ||
      !/^[a-fA-F0-9]{64}$/.test(razorpaySignature)
    ) {
      res.status(400).json({ error: 'Invalid Razorpay payment verification payload.' });
      return;
    }

    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedSignature, 'hex');
    const receivedBuf = Buffer.from(razorpaySignature, 'hex');

    if (
      expectedBuf.length !== receivedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, receivedBuf)
    ) {
      res.status(400).json({ error: 'Razorpay payment signature verification failed.' });
      return;
    }

    res.json({
      verified: true,
      orderId: razorpayOrderId,
      paymentId: razorpayPaymentId,
    });
  });

  // SEO robots.txt
  app.get('/robots.txt', (req, res) => {
    const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /checkout\nDisallow: /account\nSitemap: ${origin}/sitemap.xml\n`
    );
  });

  // SEO sitemap.xml
  app.get('/sitemap.xml', (req, res) => {
    const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const staticRoutes = ['/', '/shop', '/track-order', '/product/wireless-mic-ui7', '/s/zeenkart/wireless-mic/ui7'];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticRoutes
  .map(
    (r) => `  <url>
    <loc>${origin}${r}</loc>
    <changefreq>daily</changefreq>
    <priority>${r === '/' ? '1.0' : '0.8'}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;
    res.type('application/xml').send(xml);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Zeenkart storefront server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
