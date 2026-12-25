import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';

type UnauthorizedHandler = (requestUrl?: string) => void;

class ApiClient {
  private static instance: AxiosInstance;
  private static onUnauthorized: UnauthorizedHandler | null = null;

  private constructor() {}

  public static setUnauthorizedHandler(handler: UnauthorizedHandler): void {
    ApiClient.onUnauthorized = handler;
  }

  public static getInstance(): AxiosInstance {
    if (!ApiClient.instance) {
      const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';

      ApiClient.instance = axios.create({
        baseURL,
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      });

      // Request Interceptor: Inject JWT Token jika tersedia
      ApiClient.instance.interceptors.request.use(
        (config: InternalAxiosRequestConfig) => {
          const token = localStorage.getItem('loker_auth_token');
          if (token && config.headers) {
            config.headers.Authorization = `Bearer ${token}`;
          }
          return config;
        },
        (error) => Promise.reject(error)
      );

      // Response Interceptor: Tangani error 401 (token expired / invalid)
      ApiClient.instance.interceptors.response.use(
        (response) => response,
        (error: AxiosError) => {
          if (error.response?.status === 401) {
            const reqUrl = error.config?.url || '';
            const isAuthAttempt =
              reqUrl.includes('/auth/login') || reqUrl.includes('/auth/register');

            if (!isAuthAttempt) {
              if (ApiClient.onUnauthorized) {
                ApiClient.onUnauthorized(reqUrl);
              } else {
                localStorage.removeItem('loker_auth_token');
                localStorage.removeItem('loker_auth_user');
                const currentPath = window.location.pathname;
                if (currentPath !== '/login' && currentPath !== '/register') {
                  window.location.href = '/login';
                }
              }
            }
          }
          return Promise.reject(error);
        }
      );
    }

    return ApiClient.instance;
  }
}

export const setApiUnauthorizedHandler = ApiClient.setUnauthorizedHandler;
export const apiClient = ApiClient.getInstance();
export default apiClient;
