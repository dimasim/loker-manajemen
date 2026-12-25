import { rateLimit } from 'express-rate-limit';
import { Request } from 'express';

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

/**
 * Rate limiter berbasis IP untuk endpoint login (maks. 10 percobaan / 15 menit per IP).
 */
export const loginIpRateLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    status: 'fail',
    message: 'Terlalu banyak percobaan login. Silakan coba lagi setelah 15 menit.',
  },
});

/**
 * Rate limiter berbasis email akun untuk mencegah distributed brute-force pada satu akun
 * dari banyak IP berbeda (maks. 10 percobaan / 15 menit per email).
 */
export const loginAccountRateLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req: Request): string => {
    const rawEmail = req.body?.email;
    if (typeof rawEmail === 'string' && rawEmail.trim().length > 0) {
      return `email:${rawEmail.trim().toLowerCase()}`;
    }
    return 'email:unknown';
  },
  skip: (req: Request): boolean => {
    const rawEmail = req.body?.email;
    return typeof rawEmail !== 'string' || rawEmail.trim().length === 0;
  },
  message: {
    status: 'fail',
    message: 'Terlalu banyak percobaan login untuk akun ini. Silakan coba lagi setelah 15 menit.',
  },
});

/**
 * Rate limiter berbasis IP untuk endpoint register (maks. 5 pendaftaran / 15 menit per IP).
 */
export const registerRateLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    status: 'fail',
    message: 'Terlalu banyak percobaan pendaftaran akun. Silakan coba lagi setelah 15 menit.',
  },
});
