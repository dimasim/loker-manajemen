import { z } from 'zod';

export const uuidIdParamSchema = z.object({
  id: z.string().uuid('Format ID tidak valid (harus berupa UUID)'),
});

export const uuidJobIdParamSchema = z.object({
  jobId: z.string().uuid('Format ID lowongan tidak valid (harus berupa UUID)'),
});
