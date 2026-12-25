/**
 * Memastikan URL yang akan dirender ke atribut `href` aman (hanya http:// atau https://).
 * Mengembalikan `null` jika kosong, tidak valid, atau menggunakan skema berbahaya (mis. javascript:, data:).
 */
export function safeUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Memvalidasi parameter query `redirect` agar hanya menerima path internal aplikasi
 * (mencegah open redirect seperti `//evil.com`, `/\evil.com`, atau URL eksternal).
 */
export function sanitizeRedirectPath(raw: unknown, fallback = '/dashboard'): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();

  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    /[\u0000-\u001F\u007F]/.test(trimmed)
  ) {
    return fallback;
  }

  if (
    trimmed === '/login' ||
    trimmed.startsWith('/login?') ||
    trimmed === '/register' ||
    trimmed.startsWith('/register?')
  ) {
    return fallback;
  }

  return trimmed;
}
