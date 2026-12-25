import { defineStore } from 'pinia';
import { ref } from 'vue';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
  duration: number;
}

export const useToastStore = defineStore('toast', () => {
  const toasts = ref<ToastItem[]>([]);
  let nextId = 1;
  const timers = new Map<number, ReturnType<typeof setTimeout>>();

  const remove = (id: number) => {
    const timer = timers.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.delete(id);
    }
    toasts.value = toasts.value.filter((t) => t.id !== id);
  };

  const show = (message: string, variant: ToastVariant = 'info', duration = 4000) => {
    const id = nextId++;
    toasts.value.push({ id, message, variant, duration });

    if (duration > 0) {
      const timer = setTimeout(() => {
        remove(id);
      }, duration);
      timers.set(id, timer);
    }

    return id;
  };

  const success = (message: string, duration = 3500) => show(message, 'success', duration);
  const error = (message: string, duration = 5000) => show(message, 'error', duration);
  const warning = (message: string, duration = 4500) => show(message, 'warning', duration);
  const info = (message: string, duration = 3500) => show(message, 'info', duration);

  return {
    toasts,
    show,
    remove,
    success,
    error,
    warning,
    info,
  };
});
