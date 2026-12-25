<script setup lang="ts">
import { ref } from 'vue';
import { useJobStore } from '../stores/job.store';
import { useToastStore } from '../../../core/stores/toast.store';
import { toApiClientError } from '../../../core/utils/api-error.util';
import { JobApplication, ApplicationStatus } from '../types/job.types';
import { safeUrl } from '../../../core/utils/url.util';
import ConfirmDialog from '../../../core/components/ConfirmDialog.vue';
import { ExternalLink, Building2, Trash2 } from 'lucide-vue-next';

const emit = defineEmits<{
  (e: 'selectJob', job: JobApplication): void;
}>();

const jobStore = useJobStore();
const toastStore = useToastStore();

const pendingDeleteJob = ref<JobApplication | null>(null);
const isDeleting = ref<boolean>(false);

const handleStatusChange = async (job: JobApplication, event: Event) => {
  const target = event.target as HTMLSelectElement;
  const nextStatus = target.value as ApplicationStatus;
  const prevStatus = job.status;

  if (nextStatus === prevStatus) return;

  try {
    await jobStore.updateJobStatus(job.id, nextStatus);
    toastStore.success('Status lamaran diperbarui');
  } catch (err: unknown) {
    target.value = prevStatus;
    const apiErr = toApiClientError(err, 'Gagal memperbarui status lamaran');
    toastStore.error(apiErr.message);
  }
};

const requestDeleteJob = (job: JobApplication) => {
  pendingDeleteJob.value = job;
};

const cancelDeleteJob = () => {
  if (isDeleting.value) return;
  pendingDeleteJob.value = null;
};

const confirmDeleteJob = async () => {
  if (!pendingDeleteJob.value) return;
  isDeleting.value = true;
  try {
    await jobStore.deleteJob(pendingDeleteJob.value.id);
    toastStore.success('Catatan loker berhasil dihapus');
    pendingDeleteJob.value = null;
  } catch (err: unknown) {
    const apiErr = toApiClientError(err, 'Gagal menghapus catatan loker');
    toastStore.error(apiErr.message);
  } finally {
    isDeleting.value = false;
  }
};

const formatCurrency = (val?: string | number | null) => {
  if (!val) return '-';
  const num = typeof val === 'string' ? parseFloat(val) : val;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
};

const formatDate = (dateStr?: string | null) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};
</script>

<template>
  <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-colors duration-200">
    <div class="overflow-x-auto">
      <table class="w-full text-left text-xs border-collapse">
        <thead class="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-slate-800">
          <tr>
            <th class="py-3.5 px-4">Perusahaan & Posisi</th>
            <th class="py-3.5 px-4">Platform</th>
            <th class="py-3.5 px-4">Tipe Kerja</th>
            <th class="py-3.5 px-4">Gaji</th>
            <th class="py-3.5 px-4">Status Alur</th>
            <th class="py-3.5 px-4">Tanggal</th>
            <th class="py-3.5 px-4 text-right">Aksi</th>
          </tr>
        </thead>

        <tbody class="divide-y divide-slate-100 dark:divide-slate-800/80">
          <tr
            v-for="job in jobStore.filteredJobs"
            :key="job.id"
            @click="emit('selectJob', job)"
            class="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 cursor-pointer transition"
          >
            <!-- Company & Position -->
            <td class="py-3.5 px-4">
              <div class="font-bold text-slate-900 dark:text-white text-sm">
                {{ job.position }}
              </div>
              <div class="text-slate-500 dark:text-slate-400 flex items-center space-x-1.5 mt-0.5">
                <Building2 class="w-3 h-3 text-slate-400" />
                <span>{{ job.companyName }}</span>
                <span v-if="job.location">&bull; {{ job.location }}</span>
              </div>
            </td>

            <!-- Platform -->
            <td class="py-3.5 px-4">
              <span v-if="job.platform" class="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-medium border border-indigo-100 dark:border-indigo-900/40">
                {{ job.platform.name }}
              </span>
              <span v-else class="text-slate-400">-</span>
            </td>

            <!-- Work Type -->
            <td class="py-3.5 px-4 font-medium text-slate-700 dark:text-slate-300">
              {{ job.workType }}
            </td>

            <!-- Salary -->
            <td class="py-3.5 px-4 font-semibold text-emerald-600 dark:text-emerald-400">
              {{ formatCurrency(job.expectedSalary) }}
            </td>

            <!-- Status Dropdown Quick Update -->
            <td class="py-3.5 px-4" @click.stop>
              <select
                :value="job.status"
                @change="handleStatusChange(job, $event)"
                class="text-xs font-bold py-1 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-sm focus:ring-2 focus:ring-indigo-500"
              >
                <option value="WISHLIST">📌 Wishlist</option>
                <option value="APPLIED">📤 Terkirim</option>
                <option value="TEST">📝 Tes Koding</option>
                <option value="INTERVIEW_HR">🗣️ Wawancara HR</option>
                <option value="INTERVIEW_USER">👥 Wawancara User</option>
                <option value="OFFERING">🎉 Offering</option>
                <option value="ACCEPTED">🚀 Diterima</option>
                <option value="REJECTED">❌ Ditolak</option>
                <option value="WITHDRAWN">⛔ Batal</option>
              </select>
            </td>

            <!-- Date -->
            <td class="py-3.5 px-4 text-slate-500 dark:text-slate-400">
              {{ formatDate(job.appliedDate || job.createdAt) }}
            </td>

            <!-- Actions -->
            <td class="py-3.5 px-4 text-right" @click.stop>
              <div class="flex items-center justify-end space-x-2">
                <a
                  v-if="safeUrl(job.jobUrl)"
                  :href="safeUrl(job.jobUrl)!"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="p-1.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                  title="Buka Link Loker Asli"
                >
                  <ExternalLink class="w-4 h-4" />
                </a>

                <button
                  type="button"
                  @click="requestDeleteJob(job)"
                  class="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition"
                  title="Hapus"
                >
                  <Trash2 class="w-4 h-4" />
                </button>
              </div>
            </td>
          </tr>

          <tr v-if="!jobStore.filteredJobs.length">
            <td colspan="7" class="py-10 text-center text-slate-400 text-xs">
              Belum ada data lowongan kerja yang sesuai dengan filter pencarian.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <ConfirmDialog
      :open="!!pendingDeleteJob"
      title="Hapus Catatan Loker?"
      :message="
        pendingDeleteJob
          ? `Yakin ingin menghapus catatan loker &quot;${pendingDeleteJob.position}&quot; di &quot;${pendingDeleteJob.companyName}&quot;? Tindakan ini tidak dapat dibatalkan.`
          : ''
      "
      confirm-label="Ya, Hapus"
      cancel-label="Batal"
      variant="danger"
      :loading="isDeleting"
      @confirm="confirmDeleteJob"
      @cancel="cancelDeleteJob"
    />
  </div>
</template>
