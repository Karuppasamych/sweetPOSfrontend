const TOKEN_KEY = 'token';
const REFRESH_TOKEN_KEY = 'refresh_token';
const USER_KEY = 'user';

const storage = (): Storage | null => (typeof window === 'undefined' ? null : window.localStorage);

export function getStoredToken(): string | null {
  return storage()?.getItem(TOKEN_KEY) ?? null;
}

export function setStoredToken(token: string): void {
  storage()?.setItem(TOKEN_KEY, token);
}

export function getStoredRefreshToken(): string | null {
  return storage()?.getItem(REFRESH_TOKEN_KEY) ?? null;
}

export function setStoredRefreshToken(token: string): void {
  storage()?.setItem(REFRESH_TOKEN_KEY, token);
}

export function getStoredUser<T>(): T | null {
  const raw = storage()?.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function setStoredUser(user: unknown): void {
  storage()?.setItem(USER_KEY, JSON.stringify(user));
}

export function clearStoredAuth(): void {
  const store = storage();
  if (!store) return;
  store.removeItem(USER_KEY);
  store.removeItem(TOKEN_KEY);
  store.removeItem(REFRESH_TOKEN_KEY);
}
