import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './core/router';
import { setApiUnauthorizedHandler } from './core/api/api.client';
import { sanitizeRedirectPath } from './core/utils/url.util';
import { useThemeStore } from './core/stores/theme.store';
import { useAuthStore } from './modules/auth/stores/auth.store';
import { registerSW } from 'virtual:pwa-register';
import './style.css';

const app = createApp(App);
const pinia = createPinia();

app.use(pinia);

// Inisialisasi tema Dark/Light
const themeStore = useThemeStore();
themeStore.initTheme();

// Hubungkan handler 401 API ke Pinia store & Vue Router tanpa hard-reload yang tidak perlu
const authStore = useAuthStore();
setApiUnauthorizedHandler((requestUrl?: string) => {
  authStore.logout();

  // Untuk /auth/me saat boot, router guard yang akan mengarahkan ke halaman Login
  if (requestUrl?.includes('/auth/me')) {
    return;
  }

  const currentRoute = router.currentRoute.value;
  if (currentRoute.name !== 'Login' && currentRoute.name !== 'Register') {
    const safeRedirect = sanitizeRedirectPath(currentRoute.fullPath, '');
    void router.push({
      name: 'Login',
      query: safeRedirect ? { redirect: safeRedirect } : undefined,
    });
  }
});

app.use(router);

// Inisialisasi Service Worker PWA (Auto Update)
registerSW({
  immediate: true,
  onNeedRefresh() {
    console.log('[PWA] Versi baru tersedia, siap di-update otomatis.');
  },
  onOfflineReady() {
    console.log('[PWA] Aplikasi siap dijalankan dalam mode offline!');
  },
});

// Hapus sisa cache SW `/api/jobs` dari versi lama jika masih ada di browser
if (typeof window !== 'undefined' && 'caches' in window) {
  void window.caches.delete('api-jobs-cache').catch(() => {});
}

app.mount('#app');
