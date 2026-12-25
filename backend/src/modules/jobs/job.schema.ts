import { z } from 'zod';
import { ApplicationStatus, WorkType } from '@prisma/client';
import { optionalHttpUrlSchema } from '../../core/utils/url.schema';

const isoDateOnlySchema = z.string().date();
const isoDateTimeSchema = z.string().datetime({ offset: true });

/**
 * Menerima format tanggal YYYY-MM-DD (dari <input type="date">) maupun ISO-8601 datetime.
 * String kosong dinormalisasi menjadi null. Format YYYY-MM-DD dinormalisasi ke UTC midnight
 * agar penyimpanan kolom @db.Date tidak bergeser karena timezone lokal server.
 */
const optionalDateInputSchema = (fieldLabel: string) =>
  z.preprocess(
    (val) => (val === '' ? null : val),
    z
      .string({ invalid_type_error: `${fieldLabel} harus berupa teks tanggal` })
      .trim()
      .superRefine((val, ctx) => {
        const isDateOnly = isoDateOnlySchema.safeParse(val).success;
        const isDateTime = isoDateTimeSchema.safeParse(val).success;

        if (!isDateOnly && !isDateTime) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Format ${fieldLabel} tidak valid (gunakan YYYY-MM-DD atau ISO-8601)`,
          });
          return;
        }

        const normalized = isDateOnly ? `${val}T00:00:00.000Z` : val;
        if (Number.isNaN(new Date(normalized).getTime())) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Nilai ${fieldLabel} bukan tanggal kalender yang valid`,
          });
        }
      })
      .transform((val) => (/^\d{4}-\d{2}-\d{2}$/.test(val) ? `${val}T00:00:00.000Z` : val))
      .optional()
      .nullable()
  );

const emptyQueryToUndefined = (val: unknown) => (val === '' ? undefined : val);

const baseJobFields = {
  companyName: z
    .string({ required_error: 'Nama perusahaan wajib diisi' })
    .trim()
    .min(1, 'Nama perusahaan tidak boleh kosong')
    .max(150, 'Nama perusahaan maksimal 150 karakter'),
  position: z
    .string({ required_error: 'Posisi/jabatan yang dilamar wajib diisi' })
    .trim()
    .min(1, 'Posisi tidak boleh kosong')
    .max(150, 'Posisi maksimal 150 karakter'),
  jobUrl: optionalHttpUrlSchema('Format tautan (URL) lowongan tidak valid'),
  platformId: z
    .number({ invalid_type_error: 'ID platform harus berupa angka' })
    .int('ID platform harus bilangan bulat')
    .positive('ID platform harus bilangan positif')
    .optional()
    .nullable(),
  location: z.string().trim().max(100, 'Lokasi maksimal 100 karakter').optional().nullable(),
  expectedSalary: z
    .number({ invalid_type_error: 'Ekspektasi gaji harus berupa angka' })
    .finite('Ekspektasi gaji tidak valid')
    .positive('Gaji harus berupa angka positif')
    .max(9_999_999_999, 'Ekspektasi gaji maksimal 9.999.999.999')
    .optional()
    .nullable(),
  appliedDate: optionalDateInputSchema('tanggal melamar'),
  deadline: optionalDateInputSchema('batas lamaran'),
  resumeUsed: z.string().trim().max(150, 'Versi CV maksimal 150 karakter').optional().nullable(),
  hrContact: z.string().trim().max(150, 'Kontak HR maksimal 150 karakter').optional().nullable(),
  notes: z.string().max(5000, 'Catatan maksimal 5000 karakter').optional().nullable(),
};

export const createJobSchema = z.object({
  ...baseJobFields,
  workType: z.nativeEnum(WorkType).default(WorkType.REMOTE),
  status: z.nativeEnum(ApplicationStatus).default(ApplicationStatus.WISHLIST),
});

export const updateJobSchema = z
  .object({
    ...baseJobFields,
    workType: z.nativeEnum(WorkType),
    status: z.nativeEnum(ApplicationStatus),
  })
  .partial();

export const updateJobStatusSchema = z.object({
  status: z.nativeEnum(ApplicationStatus, {
    required_error: 'Status baru wajib diisi',
  }),
});

export const jobQuerySchema = z.object({
  status: z.preprocess(emptyQueryToUndefined, z.nativeEnum(ApplicationStatus).optional()),
  platformId: z.preprocess(
    emptyQueryToUndefined,
    z
      .string({ invalid_type_error: 'platformId harus berupa parameter tunggal' })
      .regex(/^\d+$/, 'platformId harus berupa angka bulat positif')
      .transform(Number)
      .pipe(z.number().int().positive('platformId harus lebih dari 0'))
      .optional()
  ),
  workType: z.preprocess(emptyQueryToUndefined, z.nativeEnum(WorkType).optional()),
  search: z.preprocess(
    emptyQueryToUndefined,
    z
      .string({ invalid_type_error: 'search harus berupa teks tunggal' })
      .trim()
      .max(150, 'Kata kunci pencarian maksimal 150 karakter')
      .optional()
  ),
  page: z.preprocess(
    emptyQueryToUndefined,
    z
      .string({ invalid_type_error: 'page harus berupa parameter tunggal' })
      .regex(/^\d+$/, 'page harus berupa angka bulat positif')
      .transform(Number)
      .pipe(z.number().int().min(1, 'page minimal 1'))
      .optional()
  ),
  limit: z.preprocess(
    emptyQueryToUndefined,
    z
      .string({ invalid_type_error: 'limit harus berupa parameter tunggal' })
      .regex(/^\d+$/, 'limit harus berupa angka bulat positif')
      .transform(Number)
      .pipe(z.number().int().min(1, 'limit minimal 1').max(100, 'limit maksimal 100'))
      .optional()
  ),
});

export type CreateJobDTO = z.infer<typeof createJobSchema>;
export type UpdateJobDTO = z.infer<typeof updateJobSchema>;
export type UpdateJobStatusDTO = z.infer<typeof updateJobStatusSchema>;
export type JobQueryDTO = z.infer<typeof jobQuerySchema>;
