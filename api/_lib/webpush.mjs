import crypto from 'node:crypto';

export function toBase64Url(buf) {
  return Buffer.from(buf)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

export function fromBase64Url(str) {
  const padded = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

/**
 * Generates a fresh P-256 VAPID keypair in standard URL-safe base64 format
 * (65-byte uncompressed public key, 32-byte raw private key).
 */
export function generateVapidKeys() {
  const ecdh = crypto.createECDH('prime256v1');
  ecdh.generateKeys();
  return {
    publicKey: toBase64Url(ecdh.getPublicKey()),
    privateKey: toBase64Url(ecdh.getPrivateKey()),
  };
}

/**
 * Creates a VAPID ES256 JWT (RFC 8292) for the target push service origin.
 */
export function createVapidJwt({ audience, subject, publicKey, privateKey, ttlSeconds = 12 * 3600 }) {
  const pubBytes = fromBase64Url(publicKey);
  const privBytes = fromBase64Url(privateKey);
  if (pubBytes.length !== 65 || pubBytes[0] !== 0x04) {
    throw new Error('Invalid VAPID public key (expected 65-byte uncompressed P-256 point).');
  }
  if (privBytes.length !== 32) {
    throw new Error('Invalid VAPID private key (expected 32-byte P-256 scalar).');
  }

  const keyObject = crypto.createPrivateKey({
    key: {
      kty: 'EC',
      crv: 'P-256',
      x: toBase64Url(pubBytes.subarray(1, 33)),
      y: toBase64Url(pubBytes.subarray(33, 65)),
      d: toBase64Url(privBytes),
    },
    format: 'jwk',
  });

  const header = toBase64Url(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const payload = toBase64Url(
    JSON.stringify({
      aud: audience,
      exp: Math.floor(Date.now() / 1000) + ttlSeconds,
      sub: subject,
    }),
  );

  const signingInput = `${header}.${payload}`;
  const sig = crypto.sign('sha256', Buffer.from(signingInput, 'utf8'), {
    key: keyObject,
    dsaEncoding: 'ieee-p1363',
  });

  return `${signingInput}.${toBase64Url(sig)}`;
}

/**
 * Encrypts a push payload using RFC 8291 (aes128gcm) with optional deterministic
 * salt / ephemeral key overrides for RFC test-vector verification.
 */
export function encryptWebPushPayload(
  payloadBuffer,
  { p256dh, auth },
  overrides = {},
) {
  const uaPublic = fromBase64Url(p256dh);
  const authSecret = fromBase64Url(auth);

  if (uaPublic.length !== 65 || uaPublic[0] !== 0x04) {
    throw new Error('Invalid subscription p256dh key.');
  }
  if (authSecret.length !== 16) {
    throw new Error('Invalid subscription auth secret.');
  }

  const ecdh = crypto.createECDH('prime256v1');
  if (overrides.asPrivateKey) {
    ecdh.setPrivateKey(overrides.asPrivateKey);
  } else {
    ecdh.generateKeys();
  }
  const asPublic = ecdh.getPublicKey();
  const sharedSecret = ecdh.computeSecret(uaPublic);

  const keyInfo = Buffer.concat([
    Buffer.from('WebPush: info\0', 'utf8'),
    uaPublic,
    asPublic,
  ]);
  const ikm = Buffer.from(crypto.hkdfSync('sha256', sharedSecret, authSecret, keyInfo, 32));

  const salt = overrides.salt ? Buffer.from(overrides.salt) : crypto.randomBytes(16);
  const cek = Buffer.from(
    crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0', 'utf8'), 16),
  );
  const nonce = Buffer.from(
    crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0', 'utf8'), 12),
  );

  // Delimiter 0x02 marks final record (RFC 8188 / RFC 8291)
  const padded = Buffer.concat([Buffer.from(payloadBuffer), Buffer.from([0x02])]);
  const cipher = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const encrypted = Buffer.concat([cipher.update(padded), cipher.final()]);
  const tag = cipher.getAuthTag();

  const rs = Buffer.alloc(4);
  rs.writeUInt32BE(4096, 0);

  return Buffer.concat([
    salt,
    rs,
    Buffer.from([asPublic.length]),
    asPublic,
    encrypted,
    tag,
  ]);
}

/**
 * Reads VAPID configuration from Vercel environment variables.
 */
export function getVapidConfig() {
  const publicKey = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const subject = (process.env.VAPID_SUBJECT || 'mailto:tinyshift@example.com').trim();
  if (!publicKey || !privateKey) return null;
  return { publicKey, privateKey, subject };
}

/**
 * Sends an encrypted Web Push message to a browser/iOS PWA PushSubscription.
 */
export async function sendWebPush(subscription, payloadObj, vapidConfig) {
  if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
    throw new Error('Invalid PushSubscription object.');
  }

  const endpointUrl = new URL(subscription.endpoint);
  const jwt = createVapidJwt({
    audience: endpointUrl.origin,
    subject: vapidConfig.subject,
    publicKey: vapidConfig.publicKey,
    privateKey: vapidConfig.privateKey,
  });

  const payloadBuf = Buffer.from(JSON.stringify(payloadObj), 'utf8');
  const body = encryptWebPushPayload(payloadBuf, subscription.keys);

  const res = await fetch(subscription.endpoint, {
    method: 'POST',
    headers: {
      Authorization: `vapid t=${jwt}, k=${vapidConfig.publicKey}`,
      'Content-Type': 'application/octet-stream',
      'Content-Encoding': 'aes128gcm',
      'Content-Length': String(body.length),
      TTL: '86400',
      Urgency: 'high',
    },
    body,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    const err = new Error(`Push service responded ${res.status}: ${text.slice(0, 200)}`);
    err.statusCode = res.status;
    throw err;
  }

  return { status: res.status };
}

export function hashEndpoint(endpoint) {
  return crypto.createHash('sha256').update(String(endpoint)).digest('hex').slice(0, 32);
}
