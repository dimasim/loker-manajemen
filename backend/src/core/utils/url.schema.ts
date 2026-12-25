import { z } from 'zod';

/**
 * Validasi URL opsional yang hanya mengizinkan protokol http:// atau https://
 * untuk mencegah serangan Stored XSS melalui skema berbahaya seperti javascript: atau data:.
 */
export const optionalHttpUrlSchema = (invalidFormatMessage = 'Format tautan (URL) tidak valid') =>
  z
    .string()
    .trim()
    .max(2048, 'Tautan maksimal 2048 karakter')
    .superRefine((val, ctx) => {
      if (val === '') return;

      let parsed: URL;
      try {
        parsed = new URL(val);
      } catch {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: invalidFormatMessage,
        });
        return;
      }

      if (
        !/^https?:\/\//i.test(val) ||
        (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Tautan hanya boleh menggunakan protokol http atau https',
        });
      }
    })
    .optional()
    .nullable();
