import express, { type NextFunction, type Request, type Response } from 'express';
import { createAiRouter } from './aiRoutes.ts';
import { MODEL_NAME } from './geminiService.ts';

export const DEFAULT_RATE_LIMIT_WINDOW_MS = 60_000;
export const DEFAULT_RATE_LIMIT_MAX_REQUESTS = 30;

export interface RateLimiterOptions {
  windowMs?: number;
  maxRequests?: number;
}

/**
 * Creates a sliding-window IP rate limiter for AI endpoints.
 * Limitation: stores request timestamps in process memory, so limits apply per
 * server instance rather than across horizontally scaled replicas.
 */
export function createAiRateLimiter(options: RateLimiterOptions = {}) {
  const windowMs = options.windowMs ?? DEFAULT_RATE_LIMIT_WINDOW_MS;
  const maxRequests = options.maxRequests ?? DEFAULT_RATE_LIMIT_MAX_REQUESTS;
  const requestTimestampsByIp = new Map<string, number[]>();

  return function aiRateLimiter(req: Request, res: Response, next: NextFunction) {
    const clientKey = req.ip || req.socket.remoteAddress || 'local';
    const now = Date.now();
    const recent = (requestTimestampsByIp.get(clientKey) ?? []).filter(
      (ts) => now - ts < windowMs
    );

    if (recent.length >= maxRequests) {
      res.setHeader('Retry-After', String(Math.ceil(windowMs / 1000)));
      res.status(429).json({
        error: 'Too many AI requests in a short window. Please wait a minute before trying again.',
      });
      return;
    }

    recent.push(now);
    requestTimestampsByIp.set(clientKey, recent);

    if (requestTimestampsByIp.size > 500) {
      for (const [key, timestamps] of requestTimestampsByIp.entries()) {
        if (timestamps.every((ts) => now - ts >= windowMs)) {
          requestTimestampsByIp.delete(key);
        }
      }
    }

    next();
  };
}

export function apiErrorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  const errObj = err as { type?: string };
  if (err instanceof SyntaxError && errObj?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Malformed JSON request body.' });
    return;
  }
  if (errObj?.type === 'entity.too.large') {
    res.status(413).json({ error: 'Request payload is too large (256 KB limit).' });
    return;
  }
  if (req.path.startsWith('/api')) {
    res.status(500).json({ error: 'Internal server error.' });
    return;
  }
  res.status(500).send('Unexpected server error.');
}

export interface CreateAppOptions {
  attachErrorHandler?: boolean;
  rateLimit?: RateLimiterOptions;
}

export function createApp(options: CreateAppOptions = {}): express.Express {
  const { attachErrorHandler = true, rateLimit } = options;
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    next();
  });

  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, model: MODEL_NAME });
  });

  app.use('/api/ai', createAiRateLimiter(rateLimit), createAiRouter());

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (attachErrorHandler) {
    app.use(apiErrorHandler);
  }

  return app;
}
