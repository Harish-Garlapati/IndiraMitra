import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..', '..');
const randHex = (bytes) => crypto.randomBytes(bytes).toString('hex');

const apiEnv = [
  'NODE_ENV=development',
  'APP_ENV=local',
  'LOG_LEVEL=debug',
  'DATABASE_URL="mysql://root@localhost:3306/sakhi_setu"',
  'SHADOW_DATABASE_URL="mysql://root@localhost:3306/sakhi_setu_shadow"',
  'API_PORT=4000',
  'API_PREFIX=/api/v1',
  'CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000,http://localhost:3001,http://127.0.0.1:3001',
  'UPLOAD_DIR=./uploads',
  'MAX_UPLOAD_BYTES=5242880',
  `JWT_ACCESS_SECRET=${randHex(48)}`,
  `JWT_REFRESH_SECRET=${randHex(48)}`,
  'JWT_ACCESS_TTL=15m',
  'JWT_REFRESH_TTL_DAYS=7',
  `PII_ENCRYPTION_KEY=${randHex(32)}`,
  `WEBHOOK_SIMULATION_SECRET=${randHex(32)}`,
  'THROTTLE_TTL_SECONDS=60',
  'THROTTLE_LIMIT=300',
  'AUTH_THROTTLE_LIMIT=25',
  'NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1',
  'NEXT_PUBLIC_APP_NAME=SakhiSetu',
  'NEXT_PUBLIC_APP_ENV_LABEL="Independent Implementation Prototype — Demo Dataset"',
  'INTEGRATION_MODE=mock',
  '',
].join('\n');

const frontendEnv = [
  'NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1',
  'NEXT_PUBLIC_ADMIN_URL=http://localhost:3001',
  'NEXT_PUBLIC_APP_NAME=SakhiSetu',
  'NEXT_PUBLIC_APP_ENV_LABEL="Independent Implementation Prototype — Demo Dataset"',
  '',
].join('\n');

const adminEnv = [
  'NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1',
  'NEXT_PUBLIC_FRONTEND_URL=http://localhost:3000',
  'NEXT_PUBLIC_APP_NAME=SakhiSetu Admin',
  'NEXT_PUBLIC_APP_ENV_LABEL="Independent Implementation Prototype — Demo Dataset"',
  '',
].join('\n');

for (const target of [path.join(rootDir, '.env'), path.join(rootDir, 'backend', '.env')]) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, apiEnv, 'utf8');
}

for (const [dir, content] of [
  ['frontend', frontendEnv],
  ['admin', adminEnv],
]) {
  const envPath = path.join(rootDir, dir, '.env.local');
  fs.mkdirSync(path.dirname(envPath), { recursive: true });
  fs.writeFileSync(envPath, content, 'utf8');
}

console.log('Initialized local gitignored .env files for backend, frontend, and admin.');
