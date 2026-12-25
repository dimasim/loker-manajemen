import { Interview } from '@prisma/client';
import { IInterviewService, IInterviewRepository } from './interview.interface';
import { CreateInterviewDTO, UpdateInterviewDTO } from './interview.schema';
import { IJobRepository } from '../jobs/job.interface';
import { NotFoundError } from '../../core/errors/app.error';

export class InterviewService implements IInterviewService {
  private interviewRepository: IInterviewRepository;
  private jobRepository: IJobRepository;

  constructor(interviewRepository: IInterviewRepository, jobRepository: IJobRepository) {
    this.interviewRepository = interviewRepository;
    this.jobRepository = jobRepository;
  }

  private async ensureJobOwnership(userId: string, applicationId: string): Promise<void> {
    const isOwned = await this.jobRepository.existsById(userId, applicationId);
    if (!isOwned) {
      throw new NotFoundError('Lowongan kerja tidak ditemukan atau bukan milik akun Anda.');
    }
  }

  public async getInterviewsByJobId(userId: string, applicationId: string): Promise<Interview[]> {
    await this.ensureJobOwnership(userId, applicationId);
    return this.interviewRepository.findByJobId(userId, applicationId);
  }

  public async createInterview(userId: string, dto: CreateInterviewDTO): Promise<Interview> {
    await this.ensureJobOwnership(userId, dto.applicationId);
    return this.interviewRepository.create(dto);
  }

  public async updateInterview(
    userId: string,
    id: string,
    dto: UpdateInterviewDTO
  ): Promise<Interview> {
    const updated = await this.interviewRepository.update(userId, id, dto);
    if (!updated) {
      throw new NotFoundError('Jadwal interview tidak ditemukan atau bukan milik akun Anda.');
    }
    return updated;
  }

  public async deleteInterview(userId: string, id: string): Promise<void> {
    const deleted = await this.interviewRepository.delete(userId, id);
    if (!deleted) {
      throw new NotFoundError('Jadwal interview tidak ditemukan atau bukan milik akun Anda.');
    }
  }
}
