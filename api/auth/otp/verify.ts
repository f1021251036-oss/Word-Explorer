import {
  type ApiRequest,
  type ApiResponse,
  EMAIL_REGEX,
  OTP_KEY_TTL_SECONDS,
  OTP_MAX_ATTEMPTS,
  RATE_WINDOW_SECONDS,
  consumeRateLimit,
  getClientIp,
  getRedis,
  hashOtp,
  logError,
  otpKeys,
  parseOtpRecord,
  prepareApi,
  readJsonBody,
  readPepper,
  timingSafeHexEquals,
} from '../../_lib/shared.js';

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!prepareApi(req, res, ['POST'])) return;

  try {
    const redis = getRedis();
    const pepper = readPepper();
    if (!redis || !pepper) {
      res.status(503).json({
        ok: false,
        error: 'Penyimpanan kode OTP atau OTP_PEPPER_SECRET belum dikonfigurasi pada server.',
      });
      return;
    }

    const ip = getClientIp(req);
    if (!(await consumeRateLimit(redis, `ip_otp_verify:${ip}`, 30, RATE_WINDOW_SECONDS))) {
      res.status(429).json({
        ok: false,
        error: 'Terlalu banyak percobaan verifikasi. Tunggu beberapa menit.',
      });
      return;
    }

    const body = readJsonBody(req);
    const rawEmail = typeof body.email === 'string' ? body.email : '';
    const email = rawEmail.trim().toLowerCase();
    const code = typeof body.code === 'string' ? body.code.trim() : '';

    if (!email || !EMAIL_REGEX.test(email) || !/^\d{6}$/.test(code)) {
      res.status(400).json({ ok: false, error: 'Masukkan email dan kode OTP 6-digit yang valid.' });
      return;
    }

    const keys = otpKeys(email);
    const record = parseOtpRecord(await redis.get<string>(keys.record));
    if (!record) {
      res.status(400).json({ ok: false, error: 'Sesi OTP tidak ditemukan atau sudah digunakan.' });
      return;
    }

    // Count the attempt first (atomic), so parallel guesses cannot exceed the limit.
    const attempts = await redis.incr(keys.attempts);
    if (attempts === 1) await redis.expire(keys.attempts, OTP_KEY_TTL_SECONDS);

    if (attempts > OTP_MAX_ATTEMPTS) {
      await redis.del(keys.record, keys.attempts);
      res.status(429).json({
        ok: false,
        error: 'Terlalu banyak percobaan salah (maks 5x). Silakan minta kode OTP baru.',
      });
      return;
    }

    if (Date.now() > record.expiresAt) {
      await redis.del(keys.record, keys.attempts);
      res.status(400).json({
        ok: false,
        error: 'Kode OTP telah kadaluarsa (> 5 menit). Silakan kirim ulang kode.',
      });
      return;
    }

    const candidateHash = hashOtp(pepper, email, code);
    if (!timingSafeHexEquals(candidateHash, record.otpHash)) {
      res.status(401).json({
        ok: false,
        error: `Kode OTP tidak cocok (${attempts}/${OTP_MAX_ATTEMPTS} percobaan gagal).`,
        attemptsRemaining: Math.max(0, OTP_MAX_ATTEMPTS - attempts),
      });
      return;
    }

    await redis.del(keys.record, keys.attempts);
    res.status(200).json({ ok: true, verified: true, email });
  } catch (err) {
    logError('otp/verify handler', err);
    res.status(500).json({ ok: false, error: 'Kesalahan internal server.' });
  }
}
