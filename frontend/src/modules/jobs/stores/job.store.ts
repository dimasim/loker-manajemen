import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { JobApiService } from '../services/job.api';
import { toApiClientError } from '../../../core/utils/api-error.util';
import {
  JobApplication,
  Platform,
  CreateJobPayload,
  CreateInterviewPayload,
  ApplicationStatus,
} from '../types/job.types';

export const useJobStore = defineStore('jobs', () => {
  const jobs = ref<JobApplication[]>([]);
  const platforms = ref<Platform[]>([]);
  const stats = ref<Record<string, number>>({});
  const isFetching = ref<boolean>(false);
  const isSaving = ref<boolean>(false);
  const error = ref<string | null>(null);

  // Alias kompatibilitas untuk loading daftar utama
  const isLoading = computed(() => isFetching.value);

  // Filters & View Mode
  const searchQuery = ref<string>('');
  const filterWorkType = ref<string>('');
  const viewMode = ref<'kanban' | 'table'>('kanban');

  // Selected Job ID (single source of truth dari jobs[])
  const selectedJobId = ref<string | null>(null);

  const selectedJob = computed<JobApplication | null>(() => {
    if (!selectedJobId.value) return null;
    return jobs.value.find((j) => j.id === selectedJobId.value) ?? null;
  });

  /**
   * Total seluruh loker dari agregasi stats backend (fallback ke jobs.length bila stats kosong)
   */
  const totalJobs = computed<number>(() => {
    const counts = Object.values(stats.value);
    if (counts.length === 0) return jobs.value.length;
    return counts.reduce((sum, count) => sum + count, 0);
  });

  /**
   * Filtered jobs based on search & workType
   */
  const filteredJobs = computed(() => {
    return jobs.value.filter((job) => {
      const matchSearch =
        !searchQuery.value ||
        job.companyName.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
        job.position.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
        (job.location && job.location.toLowerCase().includes(searchQuery.value.toLowerCase()));

      const matchWorkType =
        !filterWorkType.value || job.workType === filterWorkType.value;

      return matchSearch && matchWorkType;
    });
  });

  /**
   * Group jobs by status for Kanban Board
   */
  const jobsByStatus = computed(() => {
    const columns: Record<ApplicationStatus, JobApplication[]> = {
      WISHLIST: [],
      APPLIED: [],
      TEST: [],
      INTERVIEW_HR: [],
      INTERVIEW_USER: [],
      OFFERING: [],
      ACCEPTED: [],
      REJECTED: [],
      WITHDRAWN: [],
    };

    filteredJobs.value.forEach((job) => {
      if (columns[job.status]) {
        columns[job.status].push(job);
      }
    });

    return columns;
  });

  /**
   * Helper: gabungkan respons update ke objek lama agar relasi seperti `interviews` tidak hilang
   */
  const mergeJobItem = (existing: JobApplication, incoming: JobApplication): JobApplication => {
    return {
      ...existing,
      ...incoming,
      platform: incoming.platform !== undefined ? incoming.platform : existing.platform,
      interviews: incoming.interviews ?? existing.interviews ?? [],
    };
  };

  /**
   * Fetch all data
   */
  const fetchAll = async () => {
    isFetching.value = true;
    error.value = null;
    try {
      const [jobsData, platformsData, statsData] = await Promise.all([
        JobApiService.getJobs(),
        JobApiService.getPlatforms(),
        JobApiService.getStats(),
      ]);
      jobs.value = jobsData;
      platforms.value = platformsData;
      stats.value = statsData;
    } catch (err: unknown) {
      const apiErr = toApiClientError(err, 'Gagal memuat data lowongan');
      error.value = apiErr.message;
      throw apiErr;
    } finally {
      isFetching.value = false;
    }
  };

  /**
   * Create new job (memakai isSaving agar tampilan board tidak hilang)
   */
  const createJob = async (payload: CreateJobPayload) => {
    isSaving.value = true;
    try {
      const newJob = await JobApiService.createJob(payload);
      jobs.value.unshift({
        ...newJob,
        interviews: newJob.interviews ?? [],
      });
      await fetchStats();
      return newJob;
    } catch (err: unknown) {
      throw toApiClientError(err, 'Gagal menyimpan loker');
    } finally {
      isSaving.value = false;
    }
  };

  /**
   * Update status (e.g. from Kanban drag/drop or dropdown)
   */
  const updateJobStatus = async (id: string, newStatus: ApplicationStatus) => {
    const jobIndex = jobs.value.findIndex((j) => j.id === id);
    if (jobIndex === -1) return;

    const previousStatus = jobs.value[jobIndex].status;
    if (previousStatus === newStatus) return;

    // Optimistic UI update
    jobs.value[jobIndex].status = newStatus;
    isSaving.value = true;

    try {
      const updated = await JobApiService.updateJobStatus(id, newStatus);
      const currentIdx = jobs.value.findIndex((j) => j.id === id);
      if (currentIdx !== -1) {
        jobs.value[currentIdx] = mergeJobItem(jobs.value[currentIdx], updated);
      }
      await fetchStats();
    } catch (err: unknown) {
      const currentIdx = jobs.value.findIndex((j) => j.id === id);
      if (currentIdx !== -1) {
        jobs.value[currentIdx].status = previousStatus;
      }
      throw toApiClientError(err, 'Gagal memperbarui status lamaran');
    } finally {
      isSaving.value = false;
    }
  };

  /**
   * Delete job
   */
  const deleteJob = async (id: string) => {
    isSaving.value = true;
    try {
      await JobApiService.deleteJob(id);
      jobs.value = jobs.value.filter((j) => j.id !== id);
      if (selectedJobId.value === id) {
        selectedJobId.value = null;
      }
      await fetchStats();
    } catch (err: unknown) {
      throw toApiClientError(err, 'Gagal menghapus loker');
    } finally {
      isSaving.value = false;
    }
  };

  /**
   * Add interview schedule (hanya push 1x ke item di jobs[])
   */
  const addInterview = async (payload: CreateInterviewPayload) => {
    isSaving.value = true;
    try {
      const newInterview = await JobApiService.createInterview(payload);
      const job = jobs.value.find((j) => j.id === payload.applicationId);
      if (job) {
        const currentList = job.interviews ?? [];
        if (!currentList.some((iv) => iv.id === newInterview.id)) {
          job.interviews = [...currentList, newInterview];
        }
      }
      return newInterview;
    } catch (err: unknown) {
      throw toApiClientError(err, 'Gagal menambah jadwal wawancara');
    } finally {
      isSaving.value = false;
    }
  };

  const fetchStats = async () => {
    try {
      stats.value = await JobApiService.getStats();
    } catch (err) {
      console.error(err);
    }
  };

  const selectJob = (jobOrId: JobApplication | string) => {
    selectedJobId.value = typeof jobOrId === 'string' ? jobOrId : jobOrId.id;
  };

  const clearSelectedJob = () => {
    selectedJobId.value = null;
  };

  /**
   * Reset seluruh state store lowongan saat user logout
   */
  const $reset = () => {
    jobs.value = [];
    platforms.value = [];
    stats.value = {};
    isFetching.value = false;
    isSaving.value = false;
    error.value = null;
    searchQuery.value = '';
    filterWorkType.value = '';
    selectedJobId.value = null;
  };

  return {
    jobs,
    platforms,
    stats,
    totalJobs,
    isFetching,
    isSaving,
    isLoading,
    error,
    searchQuery,
    filterWorkType,
    viewMode,
    selectedJobId,
    selectedJob,
    filteredJobs,
    jobsByStatus,
    fetchAll,
    createJob,
    updateJobStatus,
    deleteJob,
    addInterview,
    selectJob,
    clearSelectedJob,
    $reset,
  };
});
