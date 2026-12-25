import { PrismaClient, ApplicationStatus, Prisma } from '@prisma/client';
import { IJobRepository, JobListResult, JobWithRelations } from './job.interface';
import { CreateJobDTO, UpdateJobDTO, JobQueryDTO } from './job.schema';
import { DatabaseClient } from '../../core/database/prisma.client';

const JOB_RELATIONS_INCLUDE = {
  platform: {
    select: { id: true, name: true, url: true },
  },
  interviews: {
    orderBy: { scheduledAt: 'asc' as const },
  },
} satisfies Prisma.JobApplicationInclude;

export class JobRepository implements IJobRepository {
  private prisma: PrismaClient;

  constructor(prismaInstance?: PrismaClient) {
    this.prisma = prismaInstance || DatabaseClient.getInstance();
  }

  public async findAll(userId: string, query?: JobQueryDTO): Promise<JobListResult> {
    const where: Prisma.JobApplicationWhereInput = {
      userId,
    };

    if (query?.status) {
      where.status = query.status;
    }

    if (query?.platformId) {
      where.platformId = query.platformId;
    }

    if (query?.workType) {
      where.workType = query.workType;
    }

    if (query?.search) {
      where.OR = [
        { companyName: { contains: query.search, mode: 'insensitive' } },
        { position: { contains: query.search, mode: 'insensitive' } },
        { location: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const isPaginated = query?.page !== undefined || query?.limit !== undefined;
    if (isPaginated) {
      const page = query?.page ?? 1;
      const limit = query?.limit ?? 20;
      const skip = (page - 1) * limit;

      const [total, jobs] = await this.prisma.$transaction([
        this.prisma.jobApplication.count({ where }),
        this.prisma.jobApplication.findMany({
          where,
          include: JOB_RELATIONS_INCLUDE,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
      ]);

      return {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        jobs,
      };
    }

    const jobs = await this.prisma.jobApplication.findMany({
      where,
      include: JOB_RELATIONS_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });

    return {
      total: jobs.length,
      jobs,
    };
  }

  public async findById(userId: string, id: string): Promise<JobWithRelations | null> {
    return this.prisma.jobApplication.findFirst({
      where: { id, userId },
      include: JOB_RELATIONS_INCLUDE,
    });
  }

  public async existsById(userId: string, id: string): Promise<boolean> {
    const found = await this.prisma.jobApplication.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    return Boolean(found);
  }

  public async create(userId: string, data: CreateJobDTO): Promise<JobWithRelations> {
    return this.prisma.jobApplication.create({
      data: {
        userId,
        companyName: data.companyName.trim(),
        position: data.position.trim(),
        jobUrl: data.jobUrl || null,
        platformId: data.platformId ?? null,
        location: data.location || null,
        workType: data.workType,
        expectedSalary:
          data.expectedSalary !== undefined && data.expectedSalary !== null
            ? new Prisma.Decimal(data.expectedSalary)
            : null,
        status: data.status,
        appliedDate: data.appliedDate ? new Date(data.appliedDate) : null,
        deadline: data.deadline ? new Date(data.deadline) : null,
        resumeUsed: data.resumeUsed || null,
        hrContact: data.hrContact || null,
        notes: data.notes || null,
      },
      include: JOB_RELATIONS_INCLUDE,
    });
  }

  public async update(
    userId: string,
    id: string,
    data: UpdateJobDTO
  ): Promise<JobWithRelations | null> {
    const updateData: Prisma.JobApplicationUncheckedUpdateManyInput = {};

    if (data.companyName !== undefined) updateData.companyName = data.companyName.trim();
    if (data.position !== undefined) updateData.position = data.position.trim();
    if (data.jobUrl !== undefined) updateData.jobUrl = data.jobUrl || null;
    if (data.platformId !== undefined) updateData.platformId = data.platformId ?? null;
    if (data.location !== undefined) updateData.location = data.location || null;
    if (data.workType !== undefined) updateData.workType = data.workType;
    if (data.expectedSalary !== undefined) {
      updateData.expectedSalary =
        data.expectedSalary !== null ? new Prisma.Decimal(data.expectedSalary) : null;
    }
    if (data.status !== undefined) updateData.status = data.status;
    if (data.appliedDate !== undefined) {
      updateData.appliedDate = data.appliedDate ? new Date(data.appliedDate) : null;
    }
    if (data.deadline !== undefined) {
      updateData.deadline = data.deadline ? new Date(data.deadline) : null;
    }
    if (data.resumeUsed !== undefined) updateData.resumeUsed = data.resumeUsed || null;
    if (data.hrContact !== undefined) updateData.hrContact = data.hrContact || null;
    if (data.notes !== undefined) updateData.notes = data.notes || null;

    // Update atomik dengan filter kepemilikan userId (menghindari TOCTOU)
    const updated = await this.prisma.jobApplication.updateMany({
      where: { id, userId },
      data: updateData,
    });

    if (updated.count === 0) return null;

    return this.findById(userId, id);
  }

  public async updateStatus(
    userId: string,
    id: string,
    status: ApplicationStatus
  ): Promise<JobWithRelations | null> {
    if (status === ApplicationStatus.APPLIED) {
      // Isi appliedDate secara atomik hanya bila sebelumnya masih null
      const withAppliedDate = await this.prisma.jobApplication.updateMany({
        where: { id, userId, appliedDate: null },
        data: { status, appliedDate: new Date() },
      });

      if (withAppliedDate.count === 0) {
        const withoutAppliedDate = await this.prisma.jobApplication.updateMany({
          where: { id, userId },
          data: { status },
        });
        if (withoutAppliedDate.count === 0) return null;
      }
    } else {
      const updated = await this.prisma.jobApplication.updateMany({
        where: { id, userId },
        data: { status },
      });
      if (updated.count === 0) return null;
    }

    return this.findById(userId, id);
  }

  public async delete(userId: string, id: string): Promise<boolean> {
    const deleted = await this.prisma.jobApplication.deleteMany({
      where: { id, userId },
    });

    return deleted.count > 0;
  }

  public async countByStatus(userId: string): Promise<Record<string, number>> {
    const counts = await this.prisma.jobApplication.groupBy({
      by: ['status'],
      where: { userId },
      _count: { status: true },
    });

    const result: Record<string, number> = {};
    for (const item of counts) {
      result[item.status] = item._count.status;
    }

    return result;
  }
}
