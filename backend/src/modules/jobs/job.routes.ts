import { Router } from 'express';
import { JobRepository } from './job.repository';
import { JobService } from './job.service';
import { JobController } from './job.controller';
import { PlatformRepository } from '../platforms/platform.repository';
import { AuthMiddleware } from '../../core/middlewares/auth.middleware';
import { ValidationMiddleware } from '../../core/middlewares/validate.middleware';
import { uuidIdParamSchema } from '../../core/utils/params.schema';
import {
  createJobSchema,
  updateJobSchema,
  updateJobStatusSchema,
  jobQuerySchema,
} from './job.schema';

export class JobRoutes {
  public router: Router;
  private jobController: JobController;

  constructor() {
    this.router = Router();

    // Dependency Injection
    const jobRepository = new JobRepository();
    const platformRepository = new PlatformRepository();
    const jobService = new JobService(jobRepository, platformRepository);
    this.jobController = new JobController(jobService);

    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    // Semua endpoint loker dilindungi oleh AuthMiddleware (hanya pemilik akun yang dapat mengakses)
    this.router.use(AuthMiddleware.authenticate);

    this.router.get(
      '/',
      ValidationMiddleware.validate(jobQuerySchema, 'query'),
      this.jobController.getAll
    );

    this.router.get('/stats', this.jobController.getStats);

    this.router.get(
      '/:id',
      ValidationMiddleware.validate(uuidIdParamSchema, 'params'),
      this.jobController.getById
    );

    this.router.post(
      '/',
      ValidationMiddleware.validate(createJobSchema),
      this.jobController.create
    );

    this.router.put(
      '/:id',
      ValidationMiddleware.validate(uuidIdParamSchema, 'params'),
      ValidationMiddleware.validate(updateJobSchema),
      this.jobController.update
    );

    this.router.patch(
      '/:id/status',
      ValidationMiddleware.validate(uuidIdParamSchema, 'params'),
      ValidationMiddleware.validate(updateJobStatusSchema),
      this.jobController.updateStatus
    );

    this.router.delete(
      '/:id',
      ValidationMiddleware.validate(uuidIdParamSchema, 'params'),
      this.jobController.delete
    );
  }
}

export const jobRouter = new JobRoutes().router;
export default jobRouter;
