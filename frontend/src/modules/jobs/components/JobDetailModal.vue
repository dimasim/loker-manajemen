<script setup lang="ts">
import { ref, computed } from 'vue';
import { useJobStore } from '../stores/job.store';
import { useToastStore } from '../../../core/stores/toast.store';
import { toApiClientError, extractFieldErrors } from '../../../core/utils/api-error.util';
import { ApplicationStatus, InterviewStage } from '../types/job.types';
import { safeUrl } from '../../../core/utils/url.util';
import ConfirmDialog from '../../../core/components/ConfirmDialog.vue';
import {
  X,
  ExternalLink,
  Building2,
  Video,
  User,
  Plus,
  Trash2,
  Clock,
  AlertCircle,
} from 'lucide-vue-next';

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const jobStore = useJobStore();
const toastStore = useToastStore();

const job = computed(() => jobStore.selectedJob);
const safeJobUrl = computed(() => safeUrl(job.value?.jobUrl));

// Form interview
const showAddInterview = ref<boolean>(false);
const interviewStage = ref<InterviewStage>('HR_INTERVIEW');
const scheduledAt = ref<string>('');
const meetingLink = ref<string>('');
const interviewer = ref<string>('');
const interviewNotes = ref<string>('');
const isSubmittingInterview = ref<boolean>(false);
const interviewError = ref<string>('');
const interviewFieldErrors = ref<Record<string, string>>({});

// Confirm delete state
const showDeleteConfirm = ref<boolean>(false);
const isDeleting = ref<boolean>(false);

const clearInterviewFieldError = (field: string) => {
  if (interviewFieldErrors.value[field]) {
    const next = { ...interviewFieldErrors.value };
    delete next[field];
    interviewFieldErrors.value = next;
  }
};

const resetInterviewForm = () => {
  scheduledAt.value = '';
  meetingLink.value = '';
  interviewer.value = '';
  interviewNotes.value = '';
  interviewError.value = '';
  interviewFieldErrors.value = {};
};

const cancelAddInterview = () => {
  showAddInterview.value = false;
  resetInterviewForm();
};

const handleStatusChange = async (e: Event) => {
  const currentJob = job.value;
  if (!currentJob) return;

  const target = e.target as HTMLSelectElement;
  const nextStatus = target.value as ApplicationStatus;
  const prevStatus = currentJob.status;

  if (nextStatus === prevStatus) return;

  try {
    await jobStore.updateJobStatus(currentJob.id, nextStatus);
    toastStore.success('Status lamaran diperbarui');
  } catch (err: unknown) {
    target.value = prevStatus;
    const apiErr = toApiClientError(err, 'Gagal memperbarui status lamaran');
    toastStore.error(apiErr.message);
  }
};

const handleAddInterview = async () => {
  const currentJob = job.value;
  if (!currentJob) return;

  interviewError.value = '';
  interviewFieldErrors.value = {};

  if (!scheduledAt.value) {
    interviewFieldErrors.value = {
      scheduledAt: 'Jadwal waktu wawancara wajib diisi',
    };
    return;
  }

  const parsedDate = new Date(scheduledAt.value);
  if (Number.isNaN(parsedDate.getTime())) {
    interviewFieldErrors.value = {
      scheduledAt: 'Format waktu dan tanggal tidak valid',
    };
    return;
  }

  isSubmittingInterview.value = true;
  try {
    await jobStore.addInterview({
      applicationId: currentJob.id,
      stage: interviewStage.value,
      scheduledAt: parsedDate.toISOString(),
      meetingLink: meetingLink.value.trim() || undefined,
      interviewer: interviewer.value.trim() || undefined,
      notes: interviewNotes.value.trim() || undefined,
    });
    showAddInterview.value = false;
    resetInterviewForm();
    toastStore.success('Jadwal wawancara berhasil ditambahkan');
  } catch (err: unknown) {
    const apiErr = toApiClientError(err, 'Gagal menambah jadwal wawancara');
    interviewFieldErrors.value = extractFieldErrors(apiErr);
    interviewError.value = apiErr.message;
    toastStore.error(apiErr.message);
  } finally {
    isSubmittingInterview.value = false;
  }
};

const confirmDeleteJob = async () => {
  const currentJob = job.value;
  if (!currentJob) return;

  isDeleting.value = true;
  try {
    await jobStore.deleteJob(currentJob.id);
    toastStore.success('Catatan loker berhasil dihapus');
    showDeleteConfirm.value = false;
    emit('close');
  } catch (err: unknown) {
    const apiErr = toApiClientError(err, 'Gagal menghapus catatan loker');
    toastStore.error(apiErr.message);
  } finally {
    isDeleting.value = false;
  }
};

const formatDateTime = (dateStr: string) => {
  return new Date(dateStr).toLocaleString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};
</script>

<template>
  <div v-if="job" class="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden transition-colors duration-200">
      <!-- Modal Header -->
      <div class="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between">
        <div class="min-w-0 pr-4">
          <div class="flex items-center space-x-2 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
            <Building2 class="w-4 h-4 text-indigo-500" />
            <span>{{ job.companyName }}</span>
            <span v-if="job.location">&bull; {{ job.location }}</span>
          </div>
          <h2 class="text-xl font-bold text-slate-900 dark:text-white leading-tight">
            {{ job.position }}
          </h2>
        </div>

        <button
          @click="emit('close')"
          class="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Modal Body -->
      <div class="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
        <!-- Direct External Link Banner -->
        <div
          v-if="safeJobUrl"
          class="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/50 flex items-center justify-between gap-4"
        >
          <div class="min-w-0">
            <div class="text-xs font-semibold text-indigo-900 dark:text-indigo-300">Tautan Postingan Loker Asli</div>
            <div class="text-xs text-indigo-700 dark:text-indigo-400 truncate font-mono mt-0.5">
              {{ safeJobUrl }}
            </div>
          </div>
          <a
            :href="safeJobUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow transition flex-shrink-0"
          >
            <span>Buka Link Loker</span>
            <ExternalLink class="w-3.5 h-3.5" />
          </a>
        </div>

        <!-- Status & Meta Grid -->
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
          <div>
            <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Status Lamaran</div>
            <select
              :value="job.status"
              @change="handleStatusChange"
              class="w-full text-xs font-bold py-1.5 px-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-white focus:ring-2 focus:ring-indigo-500"
            >
              <option value="WISHLIST">📌 Wishlist</option>
              <option value="APPLIED">📤 Terkirim (Applied)</option>
              <option value="TEST">📝 Tes Koding / Psikotes</option>
              <option value="INTERVIEW_HR">🗣️ Interview HR</option>
              <option value="INTERVIEW_USER">👥 Interview User</option>
              <option value="OFFERING">🎉 Offering Letter</option>
              <option value="ACCEPTED">🚀 Diterima (Accepted)</option>
              <option value="REJECTED">❌ Ditolak (Rejected)</option>
              <option value="WITHDRAWN">⛔ Batal (Withdrawn)</option>
            </select>
          </div>

          <div>
            <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Tipe Kerja</div>
            <div class="text-xs font-bold text-slate-800 dark:text-slate-200 mt-1">
              {{ job.workType }}
            </div>
          </div>

          <div>
            <div class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Platform Asal</div>
            <div class="text-xs font-bold text-slate-800 dark:text-slate-200 mt-1">
              {{ job.platform?.name || 'Manual Input' }}
            </div>
          </div>
        </div>

        <!-- Notes Section -->
        <div v-if="job.notes">
          <h4 class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Catatan Pribadi</h4>
          <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
            {{ job.notes }}
          </div>
        </div>

        <!-- Interview Section -->
        <div class="border-t border-slate-200 dark:border-slate-800 pt-5">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h4 class="text-sm font-bold text-slate-900 dark:text-white">Jadwal Interview & Tes</h4>
              <p class="text-xs text-slate-500">Catat link Google Meet, Zoom, dan catatan interview</p>
            </div>
            <button
              v-if="!showAddInterview"
              type="button"
              @click="showAddInterview = true"
              class="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 transition"
            >
              <Plus class="w-3.5 h-3.5" />
              <span>Jadwal Baru</span>
            </button>
          </div>

          <!-- Add Interview Form -->
          <form
            v-if="showAddInterview"
            @submit.prevent="handleAddInterview"
            novalidate
            class="mb-4 p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 space-y-3"
          >
            <div class="text-xs font-bold text-indigo-900 dark:text-indigo-300">Tambah Jadwal Baru</div>

            <div
              v-if="interviewError"
              class="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2"
            >
              <AlertCircle class="w-3.5 h-3.5 flex-shrink-0" />
              <span>{{ interviewError }}</span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Tahap</label>
                <select
                  v-model="interviewStage"
                  @change="clearInterviewFieldError('stage')"
                  class="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-800 border dark:text-white"
                  :class="
                    interviewFieldErrors.stage
                      ? 'border-rose-400 dark:border-rose-500 focus:ring-rose-500'
                      : 'border-slate-300 dark:border-slate-700'
                  "
                >
                  <option value="HR_INTERVIEW">Wawancara HR</option>
                  <option value="TECH_TEST">Tes Teknis / Koding</option>
                  <option value="USER_INTERVIEW">Wawancara User / Lead</option>
                  <option value="FINAL_INTERVIEW">Final / BOD Interview</option>
                  <option value="OTHER">Lainnya</option>
                </select>
                <p v-if="interviewFieldErrors.stage" class="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                  {{ interviewFieldErrors.stage }}
                </p>
              </div>

              <div>
                <label class="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Waktu & Tanggal <span class="text-rose-500">*</span>
                </label>
                <input
                  v-model="scheduledAt"
                  type="datetime-local"
                  required
                  @input="clearInterviewFieldError('scheduledAt')"
                  class="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-800 border dark:text-white"
                  :class="
                    interviewFieldErrors.scheduledAt
                      ? 'border-rose-400 dark:border-rose-500 focus:ring-rose-500'
                      : 'border-slate-300 dark:border-slate-700'
                  "
                />
                <p v-if="interviewFieldErrors.scheduledAt" class="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                  {{ interviewFieldErrors.scheduledAt }}
                </p>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Link Panggilan Video</label>
                <input
                  v-model="meetingLink"
                  type="url"
                  placeholder="https://meet.google.com/..."
                  @input="clearInterviewFieldError('meetingLink')"
                  class="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-800 border dark:text-white"
                  :class="
                    interviewFieldErrors.meetingLink
                      ? 'border-rose-400 dark:border-rose-500 focus:ring-rose-500'
                      : 'border-slate-300 dark:border-slate-700'
                  "
                />
                <p v-if="interviewFieldErrors.meetingLink" class="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                  {{ interviewFieldErrors.meetingLink }}
                </p>
              </div>

              <div>
                <label class="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Nama Interviewer</label>
                <input
                  v-model="interviewer"
                  type="text"
                  placeholder="Contoh: Sarah (HR), Budi (Tech Lead)"
                  @input="clearInterviewFieldError('interviewer')"
                  class="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-800 border dark:text-white"
                  :class="
                    interviewFieldErrors.interviewer
                      ? 'border-rose-400 dark:border-rose-500 focus:ring-rose-500'
                      : 'border-slate-300 dark:border-slate-700'
                  "
                />
                <p v-if="interviewFieldErrors.interviewer" class="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                  {{ interviewFieldErrors.interviewer }}
                </p>
              </div>
            </div>

            <div>
              <label class="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Catatan Kisi-kisi / Hasil</label>
              <textarea
                v-model="interviewNotes"
                rows="2"
                placeholder="Catatan pertanyaan yang ditanyakan, feedback, dll..."
                @input="clearInterviewFieldError('notes')"
                class="w-full text-xs p-2 rounded-lg bg-white dark:bg-slate-800 border dark:text-white"
                :class="
                  interviewFieldErrors.notes
                    ? 'border-rose-400 dark:border-rose-500 focus:ring-rose-500'
                    : 'border-slate-300 dark:border-slate-700'
                "
              ></textarea>
              <p v-if="interviewFieldErrors.notes" class="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                {{ interviewFieldErrors.notes }}
              </p>
            </div>

            <div class="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                @click="cancelAddInterview"
                class="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              >
                Batal
              </button>
              <button
                type="submit"
                :disabled="isSubmittingInterview"
                class="px-4 py-1.5 text-xs font-bold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 shadow disabled:opacity-50"
              >
                {{ isSubmittingInterview ? 'Menyimpan...' : 'Simpan Jadwal' }}
              </button>
            </div>
          </form>

          <!-- Existing Interviews List -->
          <div v-if="job.interviews && job.interviews.length > 0" class="space-y-3">
            <div
              v-for="iv in job.interviews"
              :key="iv.id"
              class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div class="space-y-1">
                <div class="flex items-center space-x-2">
                  <span class="text-xs font-bold text-slate-800 dark:text-white">
                    {{ iv.stage }}
                  </span>
                  <span class="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center">
                    <Clock class="w-3 h-3 mr-1" />
                    {{ formatDateTime(iv.scheduledAt) }}
                  </span>
                </div>
                <div v-if="iv.interviewer" class="text-xs text-slate-500 flex items-center">
                  <User class="w-3 h-3 mr-1 text-slate-400" />
                  Interviewer: {{ iv.interviewer }}
                </div>
                <div v-if="iv.notes" class="text-xs text-slate-600 dark:text-slate-400 italic">
                  "{{ iv.notes }}"
                </div>
              </div>

              <div class="flex items-center space-x-2 flex-shrink-0">
                <a
                  v-if="safeUrl(iv.meetingLink)"
                  :href="safeUrl(iv.meetingLink)!"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow transition"
                >
                  <Video class="w-3.5 h-3.5" />
                  <span>Buka Video Call</span>
                </a>
              </div>
            </div>
          </div>

          <div v-else-if="!showAddInterview" class="text-center py-6 text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
            Belum ada jadwal wawancara untuk lowongan ini.
          </div>
        </div>
      </div>

      <!-- Modal Footer -->
      <div class="px-6 py-4 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <button
          type="button"
          @click="showDeleteConfirm = true"
          class="inline-flex items-center space-x-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 p-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
        >
          <Trash2 class="w-4 h-4" />
          <span>Hapus Loker Ini</span>
        </button>

        <button
          type="button"
          @click="emit('close')"
          class="px-5 py-2 text-xs font-bold rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-white hover:bg-slate-300 dark:hover:bg-slate-700 transition"
        >
          Tutup
        </button>
      </div>
    </div>

    <ConfirmDialog
      :open="showDeleteConfirm"
      title="Hapus Catatan Loker?"
      :message="`Yakin ingin menghapus catatan loker &quot;${job.position}&quot; di &quot;${job.companyName}&quot;? Seluruh jadwal interview terkait juga akan ikut terhapus.`"
      confirm-label="Ya, Hapus"
      cancel-label="Batal"
      variant="danger"
      :loading="isDeleting"
      @confirm="confirmDeleteJob"
      @cancel="showDeleteConfirm = false"
    />
  </div>
</template>
