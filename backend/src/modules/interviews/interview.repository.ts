import { PrismaClient, Interview, Prisma } from '@prisma/client';
import { IInterviewRepository } from './interview.interface';
import { CreateInterviewDTO, UpdateInterviewDTO } from './interview.schema';
import { DatabaseClient } from '../../core/database/prisma.client';

export class InterviewRepository implements IInterviewRepository {
  private prisma: PrismaClient;

  constructor(prismaInstance?: PrismaClient) {
    this.prisma = prismaInstance || DatabaseClient.getInstance();
  }

  public async findByJobId(userId: string, applicationId: string): Promise<Interview[]> {
    return this.prisma.interview.findMany({
      where: {
        applicationId,
        application: { userId },
      },
      orderBy: { scheduledAt: 'asc' },
    });
  }

  public async findById(userId: string, id: string): Promise<Interview | null> {
    return this.prisma.interview.findFirst({
      where: {
        id,
        application: { userId },
      },
    });
  }

  public async create(data: CreateInterviewDTO): Promise<Interview> {
    return this.prisma.interview.create({
      data: {
        applicationId: data.applicationId,
        stage: data.stage,
        scheduledAt: new Date(data.scheduledAt),
        meetingLink: data.meetingLink || null,
        interviewer: data.interviewer || null,
        notes: data.notes || null,
        isDone: false,
      },
    });
  }

  public async update(
    userId: string,
    id: string,
    data: UpdateInterviewDTO
  ): Promise<Interview | null> {
    const updateData: Prisma.InterviewUpdateManyMutationInput = {};

    if (data.stage !== undefined) updateData.stage = data.stage;
    if (data.scheduledAt !== undefined) updateData.scheduledAt = new Date(data.scheduledAt);
    if (data.meetingLink !== undefined) updateData.meetingLink = data.meetingLink || null;
    if (data.interviewer !== undefined) updateData.interviewer = data.interviewer || null;
    if (data.notes !== undefined) updateData.notes = data.notes || null;
    if (data.isDone !== undefined) updateData.isDone = data.isDone;

    // Update atomik dengan filter relasi kepemilikan userId (menghindari TOCTOU)
    const updated = await this.prisma.interview.updateMany({
      where: {
        id,
        application: { userId },
      },
      data: updateData,
    });

    if (updated.count === 0) return null;

    return this.findById(userId, id);
  }

  public async delete(userId: string, id: string): Promise<boolean> {
    const deleted = await this.prisma.interview.deleteMany({
      where: {
        id,
        application: { userId },
      },
    });

    return deleted.count > 0;
  }
}
