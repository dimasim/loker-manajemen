<script setup lang="ts">
import { onMounted, onBeforeUnmount } from 'vue';
import { AlertTriangle, X } from 'lucide-vue-next';

const props = withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'danger' | 'primary';
    loading?: boolean;
  }>(),
  {
    confirmLabel: 'Hapus',
    cancelLabel: 'Batal',
    variant: 'danger',
    loading: false,
  }
);

const emit = defineEmits<{
  (e: 'confirm'): void;
  (e: 'cancel'): void;
}>();

const handleCancel = () => {
  if (props.loading) return;
  emit('cancel');
};

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && props.open && !props.loading) {
    emit('cancel');
  }
};

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      role="dialog"
      aria-modal="true"
      class="fixed inset-0 z-[60] overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
      @click.self="handleCancel"
    >
      <div class="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden transition-colors duration-200">
        <div class="p-6">
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-start gap-3.5">
              <div
                class="w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0"
                :class="
                  variant === 'danger'
                    ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50'
                    : 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900/50'
                "
              >
                <AlertTriangle class="w-5 h-5" />
              </div>

              <div>
                <h3 class="text-base font-bold text-slate-900 dark:text-white leading-snug">
                  {{ title }}
                </h3>
                <p class="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {{ message }}
                </p>
              </div>
            </div>

            <button
              type="button"
              :disabled="loading"
              @click="handleCancel"
              class="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition disabled:opacity-50"
            >
              <X class="w-4 h-4" />
            </button>
          </div>

          <div class="mt-6 flex items-center justify-end gap-2.5">
            <button
              type="button"
              :disabled="loading"
              @click="handleCancel"
              class="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition disabled:opacity-50"
            >
              {{ cancelLabel }}
            </button>

            <button
              type="button"
              :disabled="loading"
              @click="emit('confirm')"
              class="inline-flex items-center justify-center px-4 py-2 text-xs font-bold rounded-xl text-white shadow-md transition disabled:opacity-50"
              :class="
                variant === 'danger'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-indigo-600 hover:bg-indigo-700'
              "
            >
              <span
                v-if="loading"
                class="w-3.5 h-3.5 mr-1.5 border-2 border-white border-t-transparent rounded-full animate-spin"
              ></span>
              <span>{{ loading ? 'Memproses...' : confirmLabel }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
