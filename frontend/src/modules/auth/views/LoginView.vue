<script setup lang="ts">
import { ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useAuthStore } from '../stores/auth.store';
import { sanitizeRedirectPath } from '../../../core/utils/url.util';
import { toApiClientError, extractFieldErrors } from '../../../core/utils/api-error.util';
import ThemeToggle from '../../../core/components/ThemeToggle.vue';
import { Briefcase, Lock, Mail, AlertCircle, ArrowRight } from 'lucide-vue-next';

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();

const email = ref<string>('');
const password = ref<string>('');
const errorMessage = ref<string>('');
const fieldErrors = ref<Record<string, string>>({});

const clearFieldError = (field: string) => {
  if (fieldErrors.value[field]) {
    const next = { ...fieldErrors.value };
    delete next[field];
    fieldErrors.value = next;
  }
};

const handleLogin = async () => {
  errorMessage.value = '';
  fieldErrors.value = {};

  const localErrors: Record<string, string> = {};
  if (!email.value.trim()) {
    localErrors.email = 'Email wajib diisi';
  }
  if (!password.value) {
    localErrors.password = 'Password wajib diisi';
  }
  if (Object.keys(localErrors).length > 0) {
    fieldErrors.value = localErrors;
    return;
  }

  try {
    await authStore.login({
      email: email.value.trim(),
      password: password.value,
    });
    const redirectRaw = Array.isArray(route.query.redirect)
      ? route.query.redirect[0]
      : route.query.redirect;
    const redirectPath = sanitizeRedirectPath(redirectRaw, '/dashboard');
    await router.push(redirectPath);
  } catch (err: unknown) {
    const apiErr = toApiClientError(err, 'Login gagal, periksa email dan password Anda.');
    fieldErrors.value = extractFieldErrors(apiErr);
    errorMessage.value = apiErr.message;
  }
};
</script>

<template>
  <div class="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative">
    <!-- Top-Right Theme Toggle -->
    <div class="absolute top-6 right-6">
      <ThemeToggle />
    </div>

    <div class="sm:mx-auto sm:w-full sm:max-w-md text-center">
      <div class="inline-flex w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-500 items-center justify-center text-white shadow-lg mb-4">
        <Briefcase class="w-7 h-7" />
      </div>
      <h2 class="text-3xl font-extrabold text-slate-800 dark:text-white tracking-tight">Job Tracker</h2>
      <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Kelola seluruh riwayat lowongan kerja yang Anda daftari
      </p>
    </div>

    <div class="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
      <div class="bg-white dark:bg-slate-900 py-8 px-6 shadow-sm border border-slate-200 dark:border-slate-800 rounded-2xl sm:px-10 transition-colors duration-200">
        <h3 class="text-xl font-bold text-slate-800 dark:text-white mb-6 text-center">Masuk ke Akun</h3>

        <!-- Error Alert -->
        <div
          v-if="errorMessage"
          class="mb-5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-xs flex items-center space-x-2"
        >
          <AlertCircle class="w-4 h-4 flex-shrink-0" />
          <span>{{ errorMessage }}</span>
        </div>

        <form @submit.prevent="handleLogin" novalidate class="space-y-4">
          <!-- Email Input -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Email
            </label>
            <div class="relative rounded-xl shadow-sm">
              <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Mail class="w-4 h-4" />
              </div>
              <input
                v-model="email"
                type="email"
                required
                placeholder="nama@email.com"
                @input="clearFieldError('email')"
                class="block w-full pl-10 pr-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border rounded-xl text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 transition"
                :class="
                  fieldErrors.email
                    ? 'border-rose-400 dark:border-rose-500 focus:ring-rose-500 focus:border-rose-500'
                    : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500 focus:border-indigo-500'
                "
              />
            </div>
            <p v-if="fieldErrors.email" class="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {{ fieldErrors.email }}
            </p>
          </div>

          <!-- Password Input -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Password
            </label>
            <div class="relative rounded-xl shadow-sm">
              <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock class="w-4 h-4" />
              </div>
              <input
                v-model="password"
                type="password"
                required
                placeholder="••••••••"
                @input="clearFieldError('password')"
                class="block w-full pl-10 pr-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border rounded-xl text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 transition"
                :class="
                  fieldErrors.password
                    ? 'border-rose-400 dark:border-rose-500 focus:ring-rose-500 focus:border-rose-500'
                    : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500 focus:border-indigo-500'
                "
              />
            </div>
            <p v-if="fieldErrors.password" class="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {{ fieldErrors.password }}
            </p>
          </div>

          <!-- Submit Button -->
          <button
            type="submit"
            :disabled="authStore.isLoading"
            class="w-full mt-2 flex items-center justify-center py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 shadow-md transition disabled:opacity-50"
          >
            <span v-if="!authStore.isLoading">Masuk</span>
            <span v-else class="flex items-center space-x-2">
              <span class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              <span>Memproses...</span>
            </span>
            <ArrowRight v-if="!authStore.isLoading" class="w-4 h-4 ml-1.5" />
          </button>
        </form>

        <div class="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
          Belum punya akun?
          <RouterLink
            to="/register"
            class="font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 hover:underline ml-1"
          >
            Daftar sekarang
          </RouterLink>
        </div>
      </div>
    </div>
  </div>
</template>
