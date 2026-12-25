import path from 'path';
import dotenv from 'dotenv';
import { z } from 'zod';

// Load .env dari cwd atau root monorepo jika dijalankan langsung di luar Docker
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

const FORBIDDEN_SECRETS = [
  'super_secret_jwt_key_dev_minimum_32_characters_long',
  'CHANGE_ME_GENERATE_WITH_OPENSSL_RAND_HEX_64_MIN_32_CHARS',
  'GANTI_DENGAN_HASIL_OPENSSL_RAND_HEX_64_MINIMAL_32_KARAKTER',
];

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z
    .string({ required_error: 'DATABASE_URL wajib disetel' })
    .min(1, 'DATABASE_URL tidak boleh kosong')
    .startsWith('postgresql://', 'DATABASE_URL harus diawali postgresql://'),
  JWT_SECRET: z
    .string({ required_error: 'JWT_SECRET wajib disetel' })
    .min(32, 'JWT_SECRET minimal harus 32 karakter')
    .refine(
      (val) => !FORBIDDEN_SECRETS.includes(val),
      'JWT_SECRET masih menggunakan nilai placeholder/default! Ganti dengan secret acak yang aman.'
    ),
  JWT_EXPIRES_IN: z.string().min(1).default('1d'),
  CORS_ORIGINS: z
    .string()
    .optional()
    .transform((val) =>
      val
        ? val
            .split(',')
            .map((origin) => origin.trim())
            .filter(Boolean)
        : []
    ),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('❌ [FATAL] Konfigurasi Environment Variables tidak valid:');
  for (const issue of parsedEnv.error.issues) {
    console.error(`   - ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsedEnv.data;
export default env;
