<script setup lang="ts">
import { useToastStore, ToastVariant } from '../stores/toast.store';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-vue-next';

const toastStore = useToastStore();

const variantStyles: Record<ToastVariant, string> = {
  success:
    'bg-white dark:bg-slate-900 border-emerald-200 dark:border-emerald-800/80 text-slate-800 dark:text-slate-100',
  error:
    'bg-white dark:bg-slate-900 border-rose-200 dark:border-rose-800/80 text-slate-800 dark:text-slate-100',
  warning:
    'bg-white dark:bg-slate-900 border-amber-200 dark:border-amber-800/80 text-slate-800 dark:text-slate-100',
  info:
    'bg-white dark:bg-slate-900 border-indigo-200 dark:border-indigo-800/80 text-slate-800 dark:text-slate-100',
};

const iconStyles: Record<ToastVariant, string> = {
  success: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60',
  error: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60',
  warning: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60',
  info: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60',
};
</script>

<template>
  <div
    aria-live="polite"
    class="fixed top-4 right-4 z-[70] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
  >
    <TransitionGroup
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-2 opacity-0 scale-95"
      enter-to-class="translate-y-0 opacity-100 scale-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 scale-100"
      leave-to-class="opacity-0 scale-95"
    >
      <div
        v-for="toast in toastStore.toasts"
        :key="toast.id"
        :role="toast.variant === 'error' ? 'alert' : 'status'"
        class="pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl border shadow-lg backdrop-blur-sm"
        :class="variantStyles[toast.variant]"
      >
        <div
          class="w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0"
          :class="iconStyles[toast.variant]"
        >
          <CheckCircle2 v-if="toast.variant === 'success'" class="w-4 h-4" />
          <AlertCircle v-else-if="toast.variant === 'error'" class="w-4 h-4" />
          <AlertTriangle v-else-if="toast.variant === 'warning'" class="w-4 h-4" />
          <Info v-else class="w-4 h-4" />
        </div>

        <p class="flex-1 text-xs font-medium leading-relaxed pt-1">
          {{ toast.message }}
        </p>

        <button
          type="button"
          @click="toastStore.remove(toast.id)"
          class="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition flex-shrink-0"
          aria-label="Tutup notifikasi"
        >
          <X class="w-3.5 h-3.5" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>
