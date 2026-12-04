import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(process.cwd());
const randHex = (bytes) => crypto.randomBytes(bytes).toString('hex');

const apiEnv = [
  'NODE_ENV=development',
  'APP_ENV=local',
  'LOG_LEVEL=debug',
  'DATABASE_URL="mysql://root@localhost:3306/sakhi_setu"',
  'SHADOW_DATABASE_URL="mysql://root@localhost:3306/sakhi_setu_shadow"',
  'API_PORT=4000',
  'API_PREFIX=/api/v1',
  'CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000',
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

const webEnv = [
  'NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1',
  'NEXT_PUBLIC_APP_NAME=SakhiSetu',
  'NEXT_PUBLIC_APP_ENV_LABEL="Independent Implementation Prototype — Demo Dataset"',
  '',
].join('\n');

for (const target of [path.join(rootDir, '.env'), path.join(rootDir, 'apps', 'api', '.env')]) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, apiEnv, 'utf8');
}

const webEnvPath = path.join(rootDir, 'apps', 'web', '.env.local');
fs.mkdirSync(path.dirname(webEnvPath), { recursive: true });
fs.writeFileSync(webEnvPath, webEnv, 'utf8');

console.log('Initialized local gitignored .env files for SakhiSetu.');
