import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { User } from '../../../core/types/auth.types';
import { AuthApiService } from '../services/auth.api';
import { useJobStore } from '../../jobs/stores/job.store';
import { toApiClientError } from '../../../core/utils/api-error.util';

const PRIVATE_SW_CACHES = ['api-jobs-cache'];

function readStoredUser(): User | null {
  const raw = localStorage.getItem('loker_auth_user');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    localStorage.removeItem('loker_auth_user');
    return null;
  }
}

async function clearPrivateSwCaches(): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    await Promise.all(PRIVATE_SW_CACHES.map((cacheName) => window.caches.delete(cacheName)));
  } catch {
    // Abaikan jika Cache Storage tidak tersedia (mis. non-secure context)
  }
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem('loker_auth_token'));
  const user = ref<User | null>(readStoredUser());
  const isLoading = ref<boolean>(false);
  const isInitialized = ref<boolean>(false);
  const error = ref<string | null>(null);

  let checkAuthPromise: Promise<boolean> | null = null;

  const isAuthenticated = computed(() => !!token.value);
  const userFullName = computed(() => user.value?.fullName || 'Pelamar');
  const userRole = computed(() => user.value?.role || 'USER');

  /**
   * Set authentication state
   */
  const setAuth = (authToken: string, authUser: User) => {
    token.value = authToken;
    user.value = authUser;
    isInitialized.value = true;
    localStorage.setItem('loker_auth_token', authToken);
    localStorage.setItem('loker_auth_user', JSON.stringify(authUser));
  };

  /**
   * Clear authentication state, reset store lowongan, dan hapus cache SW privat
   */
  const logout = () => {
    token.value = null;
    user.value = null;
    error.value = null;
    isInitialized.value = true;
    localStorage.removeItem('loker_auth_token');
    localStorage.removeItem('loker_auth_user');

    const jobStore = useJobStore();
    jobStore.$reset();

    void clearPrivateSwCaches();
  };

  /**
   * Action: Login
   */
  const login = async (credentials: { email: string; password: string }) => {
    isLoading.value = true;
    error.value = null;
    try {
      const data = await AuthApiService.login(credentials);
      setAuth(data.token, data.user);
      return data;
    } catch (err: unknown) {
      const apiErr = toApiClientError(err, 'Gagal login');
      error.value = apiErr.message;
      throw apiErr;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * Action: Register
   */
  const register = async (data: { fullName: string; email: string; password: string }) => {
    isLoading.value = true;
    error.value = null;
    try {
      const result = await AuthApiService.register(data);
      setAuth(result.token, result.user);
      return result;
    } catch (err: unknown) {
      const apiErr = toApiClientError(err, 'Gagal registrasi');
      error.value = apiErr.message;
      throw apiErr;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * Action: Validasi sesi dan refresh data profil saat aplikasi start
   */
  const checkAuth = async (): Promise<boolean> => {
    if (!token.value) {
      isInitialized.value = true;
      return false;
    }

    if (checkAuthPromise) {
      return checkAuthPromise;
    }

    checkAuthPromise = (async () => {
      try {
        const profile = await AuthApiService.getProfile();
        user.value = profile;
        localStorage.setItem('loker_auth_user', JSON.stringify(profile));
        return true;
      } catch {
        logout();
        return false;
      } finally {
        isInitialized.value = true;
        checkAuthPromise = null;
      }
    })();

    return checkAuthPromise;
  };

  return {
    token,
    user,
    isLoading,
    isInitialized,
    error,
    isAuthenticated,
    userFullName,
    userRole,
    login,
    register,
    logout,
    checkAuth,
  };
});
