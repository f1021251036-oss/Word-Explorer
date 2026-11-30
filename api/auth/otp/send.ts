import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import {
  type ApiRequest,
  type ApiResponse,
  EMAIL_REGEX,
  OTP_KEY_TTL_SECONDS,
  OTP_TTL_MS,
  type OtpRecord,
  RATE_WINDOW_SECONDS,
  RESEND_COOLDOWN_MS,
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
  readSmtpConfig,
  sha256Hex,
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
    if (!(await consumeRateLimit(redis, `ip_otp_send:${ip}`, 20, RATE_WINDOW_SECONDS))) {
      res.status(429).json({
        ok: false,
        error: 'Terlalu banyak permintaan dari alamat IP ini. Coba lagi nanti.',
      });
      return;
    }

    const body = readJsonBody(req);
    const rawEmail = typeof body.email === 'string' ? body.email : '';
    const email = rawEmail.trim().toLowerCase();
    const purpose = (typeof body.purpose === 'string' ? body.purpose : 'verify').slice(0, 32);

    if (!email || !EMAIL_REGEX.test(email)) {
      res.status(400).json({ ok: false, error: 'Alamat email tidak valid.' });
      return;
    }

    const smtp = readSmtpConfig();
    if (!smtp.configured) {
      res.status(503).json({
        ok: false,
        error: 'Layanan pengiriman email OTP (SMTP) belum dikonfigurasi pada server.',
      });
      return;
    }

    const keys = otpKeys(email);
    const now = Date.now();
    const existing = parseOtpRecord(await redis.get<string>(keys.record));
    if (existing && now - existing.lastSentAt < RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((RESEND_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
      res.status(429).json({
        ok: false,
        error: `Tunggu ${waitSec} detik sebelum mengirim ulang kode OTP.`,
        retryAfterSeconds: waitSec,
      });
      return;
    }

    if (!(await consumeRateLimit(redis, `email_otp_send:${sha256Hex(email)}`, 5, RATE_WINDOW_SECONDS))) {
      res.status(429).json({
        ok: false,
        error: 'Batas pengiriman OTP untuk email ini tercapai. Coba lagi dalam 15 menit.',
      });
      return;
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const record: OtpRecord = {
      otpHash: hashOtp(pepper, email, otp),
      expiresAt: now + OTP_TTL_MS,
      lastSentAt: now,
      purpose,
    };
    await redis.del(keys.attempts);
    await redis.set(keys.record, JSON.stringify(record), { ex: OTP_KEY_TTL_SECONDS });

    try {
      const transporter = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.port === 465,
        auth: { user: smtp.username, pass: smtp.password },
        connectionTimeout: 8_000,
        greetingTimeout: 8_000,
        socketTimeout: 9_000,
        tls: { rejectUnauthorized: true },
      });

      await transporter.sendMail({
        from: `"Word Explorer" <${smtp.fromEmail}>`,
        to: email,
        subject: 'Kode Verifikasi OTP Word Explorer',
        text: `Halo Penjelajah!\n\nKode OTP verifikasi akun Word Explorer kamu adalah: ${otp}\n\nKode ini berlaku selama 5 menit. Jangan bagikan kode ini kepada siapa pun.`,
        html: `
          <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #FFFDF7; border: 2px solid #15370D; border-radius: 16px;">
            <h2 style="color: #15370D; margin-top: 0;">Word Explorer — Verifikasi Email</h2>
            <p style="color: #2D4D23;">Gunakan kode OTP 6-digit berikut untuk memverifikasi akun petualanganmu:</p>
            <div style="font-size: 28px; font-weight: 800; letter-spacing: 6px; text-align: center; padding: 14px; background: #FFF2C4; border: 1.5px solid #D9A441; border-radius: 12px; color: #15370D; margin: 16px 0;">
              ${otp}
            </div>
            <p style="color: #53714B; font-size: 13px;">Kode berlaku selama 5 menit. Jika kamu tidak meminta kode ini, abaikan email ini.</p>
          </div>
        `,
      });

      res.status(200).json({ ok: true, delivery: 'smtp', expiresInSeconds: 300 });
    } catch (err) {
      await redis.del(keys.record);
      const errMsg = err instanceof Error ? err.message : String(err);
      const isAuthFailure =
        errMsg.includes('535') ||
        errMsg.includes('BadCredentials') ||
        (typeof err === 'object' &&
          err !== null &&
          'code' in err &&
          (err as { code?: string }).code === 'EAUTH');
      console.error('[WordExplorer API] SMTP send failed:', errMsg);
      res.status(502).json({
        ok: false,
        error: isAuthFailure
          ? 'Autentikasi SMTP ditolak server email (535). Pastikan SMTP_USERNAME dan App Password Gmail 16 karakter yang aktif sudah benar.'
          : 'Gagal mengirim email OTP melalui server SMTP. Periksa konfigurasi SMTP.',
      });
    }
  } catch (err) {
    logError('otp/send handler', err);
    res.status(500).json({ ok: false, error: 'Kesalahan internal server.' });
  }
}
