import crypto from 'node:crypto';
import { Redis } from '@upstash/redis';

// ---------------------------------------------------------------------------
// Minimal request/response shapes (structurally compatible with Vercel's
// VercelRequest / VercelResponse, so no extra type package is needed).
// ---------------------------------------------------------------------------
export interface ApiRequest {
  method?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  socket?: { remoteAddress?: string };
}

export interface ApiResponse {
  status(code: number): ApiResponse;
  json(body: unknown): unknown;
  setHeader(name: string, value: string): unknown;
  end(): unknown;
}

// ---------------------------------------------------------------------------
// Constants (same values as the original server.ts)
// ---------------------------------------------------------------------------
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const OTP_TTL_MS = 5 * 60_000; // code valid for 5 minutes
export const OTP_KEY_TTL_SECONDS = 6 * 60; // Redis keeps the record 1 minute longer
export const OTP_MAX_ATTEMPTS = 5;
export const RESEND_COOLDOWN_MS = 60_000;
export const RATE_WINDOW_SECONDS = 15 * 60;
const MAX_BODY_BYTES = 32 * 1024;

export const isProduction = process.env.NODE_ENV === 'production';

// ---------------------------------------------------------------------------
// Environment helpers
// ---------------------------------------------------------------------------
export function isPlaceholderEnvValue(value: string | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  const lower = trimmed.toLowerCase();
  return (
    lower.includes('your-') ||
    lower.includes('your_') ||
    lower.includes('replace-with') ||
    lower.includes('change-this') ||
    lower.includes('example.com')
  );
}

function firstEnv(...names: string[]): string {
  for (const name of names) {
    const value = (process.env[name] ?? '').trim();
    if (value) return value;
  }
  return '';
}

export function readGoogleClientId(): string {
  const value = firstEnv('GOOGLE_WEB_CLIENT_ID', 'VITE_GOOGLE_WEB_CLIENT_ID');
  return isPlaceholderEnvValue(value) ? '' : value;
}

/** Returns the OTP pepper, or null when it is missing or too short (< 16 chars). */
export function readPepper(): string | null {
  const value = firstEnv('OTP_PEPPER_SECRET');
  if (value.length < 16 || isPlaceholderEnvValue(value)) return null;
  return value;
}

export interface SmtpConfig {
  configured: boolean;
  host: string;
  port: number;
  username: string;
  password: string;
  fromEmail: string;
}

export function readSmtpConfig(): SmtpConfig {
  const host = (process.env.SMTP_HOST ?? '').trim();
  const rawPort = (process.env.SMTP_PORT ?? '').trim();
  const parsedPort = rawPort ? Number(rawPort) : 587;
  const port =
    Number.isInteger(parsedPort) && parsedPort >= 1 && parsedPort <= 65535
      ? parsedPort
      : 587;
  const username = (process.env.SMTP_USERNAME ?? '').trim();
  const rawPassword = (process.env.SMTP_PASSWORD ?? '').trim();
  const password =
    host.toLowerCase() === 'smtp.gmail.com'
      ? rawPassword.replace(/\s+/g, '')
      : rawPassword;
  const fromEmail =
    (process.env.SMTP_FROM_EMAIL ?? '').trim() ||
    (username.includes('@') ? username : 'noreply@wordexplorer.app');
  const configured =
    Boolean(host && username && password) &&
    !isPlaceholderEnvValue(host) &&
    !isPlaceholderEnvValue(username) &&
    !isPlaceholderEnvValue(password);
  return { configured, host, port, username, password, fromEmail };
}

// ---------------------------------------------------------------------------
// Upstash Redis (persistent store: OTP codes, attempts, rate limits)
// Works with the names created by the Vercel integration (KV_REST_API_*) and
// with the plain Upstash names (UPSTASH_REDIS_REST_*).
// ---------------------------------------------------------------------------
let redisClient: Redis | null = null;

export function hasRedisEnv(): boolean {
  return Boolean(
    firstEnv('KV_REST_API_URL', 'UPSTASH_REDIS_REST_URL') &&
      firstEnv('KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_TOKEN')
  );
}

export function getRedis(): Redis | null {
  if (redisClient) return redisClient;
  const url = firstEnv('KV_REST_API_URL', 'UPSTASH_REDIS_REST_URL');
  const token = firstEnv('KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_TOKEN');
  if (!url || !token) return null;
  redisClient = new Redis({ url, token, automaticDeserialization: false });
  return redisClient;
}

// ---------------------------------------------------------------------------
// Hashing and OTP records
// ---------------------------------------------------------------------------
export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function hashOtp(pepper: string, email: string, code: string): string {
  return crypto
    .createHmac('sha256', pepper)
    .update(`${email.trim().toLowerCase()}::${code}`)
    .digest('hex');
}

export function timingSafeHexEquals(aHex: string, bHex: string): boolean {
  const aBuf = Buffer.from(aHex, 'utf8');
  const bBuf = Buffer.from(bHex, 'utf8');
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

export interface OtpRecord {
  otpHash: string;
  expiresAt: number;
  lastSentAt: number;
  purpose: string;
}

export function otpKeys(email: string): { record: string; attempts: string } {
  const id = sha256Hex(email.trim().toLowerCase());
  return { record: `otp:${id}`, attempts: `otp_attempts:${id}` };
}

export function parseOtpRecord(raw: unknown): OtpRecord | null {
  let value: unknown = raw;
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!value || typeof value !== 'object') return null;
  const r = value as Record<string, unknown>;
  if (
    typeof r.otpHash !== 'string' ||
    typeof r.expiresAt !== 'number' ||
    typeof r.lastSentAt !== 'number'
  ) {
    return null;
  }
  return {
    otpHash: r.otpHash,
    expiresAt: r.expiresAt,
    lastSentAt: r.lastSentAt,
    purpose: typeof r.purpose === 'string' ? r.purpose : 'verify',
  };
}

// ---------------------------------------------------------------------------
// Rate limiting (fixed window, shared across all serverless instances)
// ---------------------------------------------------------------------------
export async function consumeRateLimit(
  redis: Redis,
  key: string,
  maxRequests: number,
  windowSeconds: number
): Promise<boolean> {
  const redisKey = `rl:${key}`;
  const count = await redis.incr(redisKey);
  if (count === 1) {
    await redis.expire(redisKey, windowSeconds);
  } else if (count > maxRequests) {
    // Safety net: make sure a blocked key can never stay forever without expiry
    const ttl = await redis.ttl(redisKey);
    if (ttl < 0) await redis.expire(redisKey, windowSeconds);
  }
  return count <= maxRequests;
}

// ---------------------------------------------------------------------------
// HTTP helpers
// ---------------------------------------------------------------------------
function headerValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return (value[0] ?? '').trim();
  return (value ?? '').trim();
}

export function getClientIp(req: ApiRequest): string {
  const real = headerValue(req.headers['x-real-ip']);
  if (real) return real;
  const forwarded = headerValue(req.headers['x-forwarded-for']);
  if (forwarded) return (forwarded.split(',')[0] ?? '').trim() || 'unknown';
  return req.socket?.remoteAddress ?? 'unknown';
}

function parseAllowedOrigins(): string[] {
  return (process.env.ALLOWED_ORIGIN ?? '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter((s) => s && !isPlaceholderEnvValue(s));
}

function requestHost(req: ApiRequest): string {
  const forwardedHost = headerValue(req.headers['x-forwarded-host']);
  const host = forwardedHost || headerValue(req.headers.host);
  return (host.split(',')[0] ?? '').trim().toLowerCase();
}

function isSameOrigin(req: ApiRequest, origin: string): boolean {
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const host = requestHost(req);
    return Boolean(host) && originHost === host;
  } catch {
    return false;
  }
}

/**
 * Applies security headers, CORS, method and body-size checks.
 * Returns false when the response has already been sent.
 * Same-origin requests (the website calling its own /api) are always allowed.
 * Other origins must be listed in ALLOWED_ORIGIN.
 */
export function prepareApi(
  req: ApiRequest,
  res: ApiResponse,
  allowedMethods: string[]
): boolean {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cache-Control', 'no-store');

  const origin = headerValue(req.headers.origin);
  if (origin) {
    const sameOrigin = isSameOrigin(req, origin);
    const listed = parseAllowedOrigins().includes(origin.replace(/\/+$/, ''));
    if (!sameOrigin && !listed) {
      res.status(403).json({ ok: false, error: 'Origin tidak diizinkan oleh kebijakan CORS.' });
      return false;
    }
    if (!sameOrigin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return false;
  }

  if (!req.method || !allowedMethods.includes(req.method)) {
    res.setHeader('Allow', allowedMethods.join(', '));
    res.status(405).json({ ok: false, error: 'Metode permintaan tidak diizinkan.' });
    return false;
  }

  const contentLength = Number(headerValue(req.headers['content-length']));
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    res.status(413).json({ ok: false, error: 'Permintaan terlalu besar.' });
    return false;
  }

  return true;
}

export function readJsonBody(req: ApiRequest): Record<string, unknown> {
  const body = req.body;
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    return body as Record<string, unknown>;
  }
  if (typeof body === 'string') {
    try {
      const parsed: unknown = JSON.parse(body);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // fall through to empty object
    }
  }
  return {};
}

export function logError(scope: string, err: unknown): void {
  // Never log tokens, codes, or secrets: only the error message text.
  console.error(`[WordExplorer API] ${scope}:`, err instanceof Error ? err.message : 'unknown error');
}
