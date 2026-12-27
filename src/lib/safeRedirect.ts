/**
 * Returns a same-origin relative path for redirects, or null when the value is unsafe.
 * Only paths that start with a single "/" are accepted.
 */
export function getSafeCallbackUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const value = raw.trim();
  if (!value.startsWith('/')) return null;
  if (value.startsWith('//') || value.startsWith('/\\')) return null;
  if (value.includes('://')) return null;
  return value;
}

export function buildLoginUrl(callbackUrl: string): string {
  const safe = getSafeCallbackUrl(callbackUrl);
  return safe ? `/login?callbackUrl=${encodeURIComponent(safe)}` : '/login';
}
