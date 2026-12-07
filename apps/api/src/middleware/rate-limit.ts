import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import type { Config } from '../config/env';

/** Sign-in and sign-up: tight per address and shop, so one attacker cannot lock out everyone. */
export const authRateLimit = (config: Config) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => config.RATE_LIMIT_DISABLED,
    keyGenerator: (req) => `${ipKeyGenerator(req.ip ?? '')}:${String((req.body as { shopCode?: unknown } | undefined)?.shopCode ?? '')}`,
    handler: (_req, res) => {
      res.status(429).json({ error: { code: 'rate_limited', message: 'Too many attempts. Try again in a few minutes.' } });
    },
  });
