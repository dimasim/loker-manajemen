import { JobApplication, ApplicationStatus, Interview } from '@prisma/client';
import { CreateJobDTO, UpdateJobDTO, JobQueryDTO } from './job.schema';

export type JobWithRelations = JobApplication & {
  platform: { id: number; name: string; url: string | null } | null;
  interviews: Interview[];
};

export interface JobListResult {
  total: number;
  page?: number;
  limit?: number;
  totalPages?: number;
  jobs: JobWithRelations[];
}

export interface IJobRepository {
  findAll(userId: string, query?: JobQueryDTO): Promise<JobListResult>;
  findById(userId: string, id: string): Promise<JobWithRelations | null>;
  existsById(userId: string, id: string): Promise<boolean>;
  create(userId: string, data: CreateJobDTO): Promise<JobWithRelations>;
  update(userId: string, id: string, data: UpdateJobDTO): Promise<JobWithRelations | null>;
  updateStatus(
    userId: string,
    id: string,
    status: ApplicationStatus
  ): Promise<JobWithRelations | null>;
  delete(userId: string, id: string): Promise<boolean>;
  countByStatus(userId: string): Promise<Record<string, number>>;
}

export interface IJobService {
  getJobs(userId: string, query?: JobQueryDTO): Promise<JobListResult>;
  getJobById(userId: string, id: string): Promise<JobWithRelations>;
  createJob(userId: string, dto: CreateJobDTO): Promise<JobWithRelations>;
  updateJob(userId: string, id: string, dto: UpdateJobDTO): Promise<JobWithRelations>;
  updateJobStatus(userId: string, id: string, status: ApplicationStatus): Promise<JobWithRelations>;
  deleteJob(userId: string, id: string): Promise<void>;
  getJobStats(userId: string): Promise<Record<string, number>>;
}
