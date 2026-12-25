import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router';
import { useAuthStore } from '../../modules/auth/stores/auth.store';
import { sanitizeRedirectPath } from '../utils/url.util';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/dashboard',
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('../../modules/auth/views/LoginView.vue'),
    meta: { guestOnly: true },
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('../../modules/auth/views/RegisterView.vue'),
    meta: { guestOnly: true },
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: () => import('../../modules/dashboard/views/DashboardView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/dashboard',
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

// Navigation Guard (Validasi sesi saat start & proteksi hak akses)
router.beforeEach(async (to) => {
  const authStore = useAuthStore();

  // Validasi token ke server sekali saat aplikasi pertama kali dibuka
  if (!authStore.isInitialized) {
    await authStore.checkAuth();
  }

  // Jika route memerlukan login dan user belum terautentikasi
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    const safeTarget = sanitizeRedirectPath(to.fullPath, '');
    return {
      name: 'Login',
      query: safeTarget ? { redirect: safeTarget } : undefined,
    };
  }

  // Jika route hanya untuk guest (login/register) dan user sudah login
  if (to.meta.guestOnly && authStore.isAuthenticated) {
    return { name: 'Dashboard' };
  }

  return true;
});

export default router;
