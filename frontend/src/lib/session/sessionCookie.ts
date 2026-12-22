import { getSessionKey } from './sessionKey';

export const SESSION_COOKIE = 'drag_session';
/** Seven days, the same as the refresh token of the backend. */
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60;
const IV_BYTES = 12;

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const fromBase64Url = (text: string) =>
  Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

function setCookie(value: string, maxAge: number): void {
  // Safari refuses Secure cookies on http://localhost.
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${SESSION_COOKIE}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Strict${secure}`;
}

function getCookie(): string | undefined {
  const prefix = `${SESSION_COOKIE}=`;
  return document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith(prefix))
    ?.slice(prefix.length);
}

export async function encrypt(value: unknown): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const data = new TextEncoder().encode(JSON.stringify(value));
  const encrypted = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await getSessionKey(), data)
  );
  return toBase64Url(new Uint8Array([...iv, ...encrypted]));
}

export const writeSessionCookie = (encrypted: string) => setCookie(encrypted, MAX_AGE_SECONDS);

export const deleteSessionCookie = () => setCookie('', 0);

/** Rejects when the cookie was changed or belongs to another key. */
export async function readSessionCookie(): Promise<unknown> {
  const cookie = getCookie();
  if (!cookie) return null;
  const bytes = fromBase64Url(cookie);
  const data = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: bytes.slice(0, IV_BYTES) },
    await getSessionKey(),
    bytes.slice(IV_BYTES)
  );
  return JSON.parse(new TextDecoder().decode(data));
}
