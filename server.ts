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
