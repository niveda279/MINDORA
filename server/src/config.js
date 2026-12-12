import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const SERVER_ROOT = path.resolve(here, '..');
export const CLIENT_DIST = path.resolve(SERVER_ROOT, '../client/dist');

const isProd = process.env.NODE_ENV === 'production';

let jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  if (isProd) throw new Error('JWT_SECRET must be set in production');
  // Development only: a random secret kept in the gitignored data folder.
  const file = path.join(SERVER_ROOT, 'data', 'dev-jwt-secret');
  try {
    jwtSecret = fs.readFileSync(file, 'utf8').trim();
  } catch {
    jwtSecret = crypto.randomBytes(32).toString('hex');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, jwtSecret, { mode: 0o600 });
  }
}

export const config = {
  isProd,
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGODB_URI || '',
  embeddedDbPath: process.env.EMBEDDED_DB_PATH || path.join(SERVER_ROOT, 'data', 'mongo'),
  jwtSecret,
  jwtExpires: process.env.JWT_EXPIRES || '8h',
  gemini: {
    apiKey: process.env.GEMINI_API_KEY || '',
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    timeoutMs: Number(process.env.GEMINI_TIMEOUT_MS) || 8000,
  },
  // Allows the admin "simulate time" option on the escalation check. Off in production.
  allowTimeSimulation: process.env.ALLOW_TIME_SIMULATION
    ? process.env.ALLOW_TIME_SIMULATION === 'true'
    : !isProd,
  minGroupSize: 5,
};
