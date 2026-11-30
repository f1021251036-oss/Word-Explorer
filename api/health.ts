import {
  type ApiRequest,
  type ApiResponse,
  getRedis,
  hasRedisEnv,
  isProduction,
  prepareApi,
  readGoogleClientId,
  readPepper,
  readSmtpConfig,
} from './_lib/shared.js';

function wantsDeepCheck(req: ApiRequest): boolean {
  try {
    return new URL(req.url ?? '', 'http://localhost').searchParams.get('deep') === '1';
  } catch {
    return false;
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!prepareApi(req, res, ['GET'])) return;

  const smtp = readSmtpConfig();
  const googleClientId = readGoogleClientId();

  // Optional live check of the Redis connection: /api/health?deep=1
  let storageReachable: boolean | undefined;
  if (wantsDeepCheck(req)) {
    const redis = getRedis();
    if (!redis) {
      storageReachable = false;
    } else {
      try {
        await redis.ping();
        storageReachable = true;
      } catch {
        storageReachable = false;
      }
    }
  }

  res.status(200).json({
    ok: true,
    smtpConfigured: smtp.configured,
    googleOAuthConfigured: Boolean(googleClientId),
    googleWebClientId: googleClientId || undefined,
    storageConfigured: hasRedisEnv(),
    otpSecretConfigured: Boolean(readPepper()),
    storageReachable,
    mode: isProduction ? 'production' : 'development',
    runtime: 'vercel-serverless',
    timestamp: new Date().toISOString(),
  });
}
