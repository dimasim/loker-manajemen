import { z } from 'zod';
import { InterviewStage } from '@prisma/client';
import { optionalHttpUrlSchema } from '../../core/utils/url.schema';

export const createInterviewSchema = z.object({
  applicationId: z.string({ required_error: 'ID lowongan wajib diisi' }).uuid('ID lowongan tidak valid'),
  stage: z.nativeEnum(InterviewStage).default(InterviewStage.HR_INTERVIEW),
  scheduledAt: z
    .string({ required_error: 'Jadwal waktu wawancara wajib diisi' })
    .datetime({ offset: true, message: 'Format jadwal wawancara tidak valid (gunakan ISO-8601)' }),
  meetingLink: optionalHttpUrlSchema('Format link meeting tidak valid'),
  interviewer: z.string().trim().max(150, 'Nama pewawancara maksimal 150 karakter').optional().nullable(),
  notes: z.string().max(5000, 'Catatan maksimal 5000 karakter').optional().nullable(),
});

export const updateInterviewSchema = z.object({
  stage: z.nativeEnum(InterviewStage).optional(),
  scheduledAt: z
    .string()
    .datetime({ offset: true, message: 'Format jadwal wawancara tidak valid (gunakan ISO-8601)' })
    .optional(),
  meetingLink: optionalHttpUrlSchema('Format link meeting tidak valid'),
  interviewer: z.string().trim().max(150, 'Nama pewawancara maksimal 150 karakter').optional().nullable(),
  notes: z.string().max(5000, 'Catatan maksimal 5000 karakter').optional().nullable(),
  isDone: z.boolean().optional(),
});

export type CreateInterviewDTO = z.infer<typeof createInterviewSchema>;
export type UpdateInterviewDTO = z.infer<typeof updateInterviewSchema>;
