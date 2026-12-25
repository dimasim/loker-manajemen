<script setup lang="ts">
import { ref } from 'vue';
import { useJobStore } from '../stores/job.store';
import { useToastStore } from '../../../core/stores/toast.store';
import { toApiClientError, extractFieldErrors } from '../../../core/utils/api-error.util';
import { ApplicationStatus, WorkType, CreateJobPayload } from '../types/job.types';
import {
  X,
  Plus,
  Link,
  Building2,
  Briefcase,
  MapPin,
  DollarSign,
  FileText,
  AlertCircle,
} from 'lucide-vue-next';

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'created'): void;
}>();

const jobStore = useJobStore();
const toastStore = useToastStore();

const form = ref<CreateJobPayload>({
  companyName: '',
  position: '',
  jobUrl: '',
  platformId: null,
  location: '',
  workType: 'REMOTE' as WorkType,
  expectedSalary: null,
  status: 'WISHLIST' as ApplicationStatus,
  notes: '',
});

const isSubmitting = ref<boolean>(false);
const errorMessage = ref<string>('');
const fieldErrors = ref<Record<string, string>>({});

const clearFieldError = (field: string) => {
  if (fieldErrors.value[field]) {
    const next = { ...fieldErrors.value };
    delete next[field];
    fieldErrors.value = next;
  }
};

const handleSubmit = async () => {
  errorMessage.value = '';
  fieldErrors.value = {};

  const localErrors: Record<string, string> = {};
  if (!form.value.companyName.trim()) {
    localErrors.companyName = 'Nama perusahaan wajib diisi';
  }
  if (!form.value.position.trim()) {
    localErrors.position = 'Posisi/jabatan yang dilamar wajib diisi';
  }
  if (Object.keys(localErrors).length > 0) {
    fieldErrors.value = localErrors;
    return;
  }

  isSubmitting.value = true;

  const rawSalary = form.value.expectedSalary as unknown;
  const parsedSalary =
    rawSalary !== null && rawSalary !== undefined && rawSalary !== ''
      ? Number(rawSalary)
      : null;

  try {
    await jobStore.createJob({
      ...form.value,
      companyName: form.value.companyName.trim(),
      position: form.value.position.trim(),
      expectedSalary: parsedSalary,
      platformId: form.value.platformId ? Number(form.value.platformId) : null,
    });
    toastStore.success('Catatan loker berhasil disimpan');
    emit('created');
    emit('close');
  } catch (err: unknown) {
    const apiErr = toApiClientError(err, 'Gagal menyimpan lowongan kerja');
    fieldErrors.value = extractFieldErrors(apiErr);
    errorMessage.value = apiErr.message;
    toastStore.error(apiErr.message);
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <div class="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="bg-white dark:bg-slate-900 rounded-3xl max-w-xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden transition-colors duration-200">
      <!-- Modal Header -->
      <div class="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <div>
          <h3 class="text-lg font-bold text-slate-900 dark:text-white">Tambah Catatan Loker Baru</h3>
          <p class="text-xs text-slate-500 dark:text-slate-400">Catat lowongan yang ingin Anda daftari atau sudah dikirim</p>
        </div>
        <button
          type="button"
          @click="emit('close')"
          class="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Error Notification -->
      <div
        v-if="errorMessage"
        class="mx-6 mt-4 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 rounded-xl text-xs flex items-center gap-2"
      >
        <AlertCircle class="w-4 h-4 flex-shrink-0" />
        <span>{{ errorMessage }}</span>
      </div>

      <!-- Form Body -->
      <form @submit.prevent="handleSubmit" novalidate class="p-6 space-y-4">
        <!-- Job URL Link -->
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
            Link / Tautan Lowongan Kerja
          </label>
          <div class="relative rounded-xl shadow-sm">
            <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Link class="w-4 h-4" />
            </div>
            <input
              v-model="form.jobUrl"
              type="url"
              placeholder="https://linkedin.com/jobs/view/... atau link postingan"
              @input="clearFieldError('jobUrl')"
              class="block w-full pl-10 pr-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border rounded-xl text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 transition"
              :class="
                fieldErrors.jobUrl
                  ? 'border-rose-400 dark:border-rose-500 focus:ring-rose-500'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500'
              "
            />
          </div>
          <p v-if="fieldErrors.jobUrl" class="mt-1 text-xs text-rose-600 dark:text-rose-400">
            {{ fieldErrors.jobUrl }}
          </p>
          <p v-else class="mt-1 text-[11px] text-slate-400">
            Tempelkan link lowongan asli agar mudah dibuka kembali kapan saja.
          </p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <!-- Company Name -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Nama Perusahaan <span class="text-rose-500">*</span>
            </label>
            <div class="relative rounded-xl shadow-sm">
              <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Building2 class="w-4 h-4" />
              </div>
              <input
                v-model="form.companyName"
                type="text"
                required
                placeholder="Contoh: PT GoTo, Shopee, Startup XYZ"
                @input="clearFieldError('companyName')"
                class="block w-full pl-10 pr-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border rounded-xl text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 transition"
                :class="
                  fieldErrors.companyName
                    ? 'border-rose-400 dark:border-rose-500 focus:ring-rose-500'
                    : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500'
                "
              />
            </div>
            <p v-if="fieldErrors.companyName" class="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {{ fieldErrors.companyName }}
            </p>
          </div>

          <!-- Position Title -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Posisi / Jabatan <span class="text-rose-500">*</span>
            </label>
            <div class="relative rounded-xl shadow-sm">
              <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Briefcase class="w-4 h-4" />
              </div>
              <input
                v-model="form.position"
                type="text"
                required
                placeholder="Contoh: Frontend Developer"
                @input="clearFieldError('position')"
                class="block w-full pl-10 pr-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border rounded-xl text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 transition"
                :class="
                  fieldErrors.position
                    ? 'border-rose-400 dark:border-rose-500 focus:ring-rose-500'
                    : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500'
                "
              />
            </div>
            <p v-if="fieldErrors.position" class="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {{ fieldErrors.position }}
            </p>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <!-- Platform Sourced -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Platform Asal
            </label>
            <select
              v-model="form.platformId"
              @change="clearFieldError('platformId')"
              class="block w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border rounded-xl text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 transition"
              :class="
                fieldErrors.platformId
                  ? 'border-rose-400 dark:border-rose-500 focus:ring-rose-500'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500'
              "
            >
              <option :value="null">Pilih Platform...</option>
              <option v-for="plat in jobStore.platforms" :key="plat.id" :value="plat.id">
                {{ plat.name }}
              </option>
            </select>
            <p v-if="fieldErrors.platformId" class="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {{ fieldErrors.platformId }}
            </p>
          </div>

          <!-- Work Type -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Tipe Kerja
            </label>
            <select
              v-model="form.workType"
              @change="clearFieldError('workType')"
              class="block w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border rounded-xl text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 transition"
              :class="
                fieldErrors.workType
                  ? 'border-rose-400 dark:border-rose-500 focus:ring-rose-500'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500'
              "
            >
              <option value="REMOTE">Remote</option>
              <option value="HYBRID">Hybrid</option>
              <option value="ON_SITE">On-Site (WFO)</option>
            </select>
            <p v-if="fieldErrors.workType" class="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {{ fieldErrors.workType }}
            </p>
          </div>

          <!-- Initial Status -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Status Awal
            </label>
            <select
              v-model="form.status"
              @change="clearFieldError('status')"
              class="block w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border rounded-xl text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 transition"
              :class="
                fieldErrors.status
                  ? 'border-rose-400 dark:border-rose-500 focus:ring-rose-500'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500'
              "
            >
              <option value="WISHLIST">📌 Wishlist (Belum Kirim)</option>
              <option value="APPLIED">📤 Terkirim (Applied)</option>
              <option value="TEST">📝 Tes Koding / Psikotes</option>
              <option value="INTERVIEW_HR">🗣️ Interview HR</option>
              <option value="INTERVIEW_USER">👥 Interview User</option>
              <option value="OFFERING">🎉 Offering Letter</option>
            </select>
            <p v-if="fieldErrors.status" class="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {{ fieldErrors.status }}
            </p>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <!-- Expected Salary -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Gaji Ditawarkan / Ekspektasi (IDR)
            </label>
            <div class="relative rounded-xl shadow-sm">
              <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <DollarSign class="w-4 h-4" />
              </div>
              <input
                v-model="form.expectedSalary"
                type="number"
                step="500000"
                placeholder="Contoh: 12000000"
                @input="clearFieldError('expectedSalary')"
                class="block w-full pl-10 pr-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border rounded-xl text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 transition"
                :class="
                  fieldErrors.expectedSalary
                    ? 'border-rose-400 dark:border-rose-500 focus:ring-rose-500'
                    : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500'
                "
              />
            </div>
            <p v-if="fieldErrors.expectedSalary" class="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {{ fieldErrors.expectedSalary }}
            </p>
          </div>

          <!-- Location -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Lokasi Kantor
            </label>
            <div class="relative rounded-xl shadow-sm">
              <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <MapPin class="w-4 h-4" />
              </div>
              <input
                v-model="form.location"
                type="text"
                placeholder="Contoh: Jakarta Selatan / BSD"
                @input="clearFieldError('location')"
                class="block w-full pl-10 pr-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border rounded-xl text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 transition"
                :class="
                  fieldErrors.location
                    ? 'border-rose-400 dark:border-rose-500 focus:ring-rose-500'
                    : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500'
                "
              />
            </div>
            <p v-if="fieldErrors.location" class="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {{ fieldErrors.location }}
            </p>
          </div>
        </div>

        <!-- Notes -->
        <div>
          <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
            Catatan Pribadi / Kisi-kisi
          </label>
          <div class="relative rounded-xl shadow-sm">
            <div class="absolute top-3 left-3.5 pointer-events-none text-slate-400">
              <FileText class="w-4 h-4" />
            </div>
            <textarea
              v-model="form.notes"
              rows="3"
              placeholder="Catatan requirement penting, tech stack yang diminta, atau nama kenalan di kantor..."
              @input="clearFieldError('notes')"
              class="block w-full pl-10 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border rounded-xl text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 transition"
              :class="
                fieldErrors.notes
                  ? 'border-rose-400 dark:border-rose-500 focus:ring-rose-500'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500'
              "
            ></textarea>
          </div>
          <p v-if="fieldErrors.notes" class="mt-1 text-xs text-rose-600 dark:text-rose-400">
            {{ fieldErrors.notes }}
          </p>
        </div>

        <!-- Buttons -->
        <div class="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            @click="emit('close')"
            class="px-4 py-2.5 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            Batal
          </button>
          <button
            type="submit"
            :disabled="isSubmitting"
            class="inline-flex items-center space-x-1.5 px-5 py-2.5 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md transition disabled:opacity-50"
          >
            <Plus class="w-4 h-4" />
            <span>{{ isSubmitting ? 'Menyimpan...' : 'Simpan Loker' }}</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
