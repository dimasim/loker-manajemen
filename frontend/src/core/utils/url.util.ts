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
