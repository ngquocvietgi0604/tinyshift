import crypto from 'node:crypto';
import { generateVapidKeys } from '../api/_lib/webpush.mjs';

const keys = generateVapidKeys();
const cronSecret = crypto.randomBytes(20).toString('hex');

console.log('=== Copy 4 bien moi truong nay vao Vercel -> Settings -> Environment Variables ===\n');
console.log(`VAPID_PUBLIC_KEY=${keys.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${keys.privateKey}`);
console.log('VAPID_SUBJECT=mailto:tinyshift@example.com');
console.log(`CRON_SECRET=${cronSecret}`);
console.log('\n=== Sau do them Upstash Redis (Vercel Storage) de co them 2 bien ===');
console.log('UPSTASH_REDIS_REST_URL=...');
console.log('UPSTASH_REDIS_REST_TOKEN=...');
