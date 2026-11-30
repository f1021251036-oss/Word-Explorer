import { OAuth2Client } from 'google-auth-library';
import {
  type ApiRequest,
  type ApiResponse,
  RATE_WINDOW_SECONDS,
  consumeRateLimit,
  getClientIp,
  getRedis,
  logError,
  prepareApi,
  readGoogleClientId,
  readJsonBody,
} from '../_lib/shared.js';

let cached: { clientId: string; client: OAuth2Client } | null = null;

function getGoogleClient(clientId: string): OAuth2Client {
  if (!cached || cached.clientId !== clientId) {
    cached = { clientId, client: new OAuth2Client(clientId) };
  }
  return cached.client;
}

// Short machine-readable reason (safe to show) to make debugging easy.
function classifyGoogleError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('wrong recipient') || m.includes('audience')) return 'AUDIENCE_MISMATCH';
  if (m.includes('used too late') || m.includes('expired')) return 'TOKEN_EXPIRED';
  if (m.includes('used too early')) return 'CLOCK_SKEW';
  if (m.includes('certificate') || m.includes('enotfound') || m.includes('network') || m.includes('fetch')) {
    return 'CERTS_UNREACHABLE';
  }
  return 'VERIFY_FAILED';
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!prepareApi(req, res, ['POST'])) return;

  try {
    // Rate limit by IP. Google login never depends on Redis: if storage is
    // missing or down, verification still works (the token itself is verified
    // cryptographically).
    const redis = getRedis();
    if (redis) {
      try {
        const ip = getClientIp(req);
        const allowed = await consumeRateLimit(redis, `ip_google_auth:${ip}`, 30, RATE_WINDOW_SECONDS);
        if (!allowed) {
          res.status(429).json({ ok: false, error: 'Terlalu banyak permintaan autentikasi Google.' });
          return;
        }
      } catch (err) {
        logError('google rate limit skipped', err);
      }
    }

    const clientId = readGoogleClientId();
    if (!clientId) {
      res.status(503).json({ ok: false, error: 'GOOGLE_WEB_CLIENT_ID belum dikonfigurasi pada server.' });
      return;
    }

    const body = readJsonBody(req);
    const idToken = typeof body.idToken === 'string' ? body.idToken.trim() : '';
    if (!idToken) {
      res.status(400).json({ ok: false, error: 'Token kredensial Google tidak ditemukan.' });
      return;
    }
    if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(idToken)) {
      res.status(400).json({ ok: false, error: 'Format token kredensial Google tidak valid.' });
      return;
    }

    try {
      const ticket = await getGoogleClient(clientId).verifyIdToken({
        idToken,
        audience: clientId,
      });
      const payload = ticket.getPayload();
      if (!payload?.email || !payload.email_verified) {
        res.status(401).json({ ok: false, error: 'Email akun Google belum terverifikasi.' });
        return;
      }

      const email = payload.email.trim().toLowerCase();
      const displayName = (payload.name ?? email.split('@')[0] ?? 'Explorer').trim();
      res.status(200).json({
        ok: true,
        user: { sub: payload.sub, email, displayName },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'unknown error';
      logError('google verify rejected', err);
      res.status(401).json({
        ok: false,
        error: 'Verifikasi token Google gagal atau kadaluarsa.',
        code: classifyGoogleError(message),
      });
    }
  } catch (err) {
    logError('google handler', err);
    res.status(500).json({ ok: false, error: 'Kesalahan internal server.' });
  }
}
