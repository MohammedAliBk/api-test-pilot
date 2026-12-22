import {
  deleteSessionCookie,
  encrypt,
  readSessionCookie,
  writeSessionCookie,
} from './sessionCookie';

export interface SessionUser {
  id: string;
  email: string;
  displayName?: string;
  avatarUrl?: string;
}

export interface Session {
  user: SessionUser;
  token?: string;
}

/** Plain-text entries of earlier versions. */
const LEGACY_TOKEN_KEY = 'api_test_pilot_token';
const LEGACY_USER_KEY = 'api_test_pilot_user';

let current: Session | null = null;
/** Rises with every change, so a slow encryption cannot undo a later sign-out. */
let revision = 0;

export const getSession = (): Session | null => current;

/**
 * Keeps the session in memory and saves an encrypted copy for the next visit.
 * Without encryption in this browser nothing is saved, and a reload signs out.
 */
export async function setSession(session: Session): Promise<void> {
  current = session;
  const mine = ++revision;
  try {
    const encrypted = await encrypt(session);
    if (mine === revision) writeSessionCookie(encrypted);
  } catch {
    if (mine === revision) deleteSessionCookie();
  }
}

export function clearSession(): void {
  current = null;
  revision++;
  deleteSessionCookie();
}

function takeLegacySession(): Session | null {
  const user = localStorage.getItem(LEGACY_USER_KEY);
  const token = localStorage.getItem(LEGACY_TOKEN_KEY) ?? undefined;
  localStorage.removeItem(LEGACY_USER_KEY);
  localStorage.removeItem(LEGACY_TOKEN_KEY);
  return user ? { user: JSON.parse(user) as SessionUser, token } : null;
}

const isSession = (value: unknown): value is Session =>
  typeof (value as Session | null)?.user?.email === 'string';

/** Loads the saved session. Call it once, before the app renders. */
export async function restoreSession(): Promise<void> {
  try {
    const legacy = takeLegacySession();
    if (isSession(legacy)) return await setSession(legacy);

    const saved = await readSessionCookie();
    current = isSession(saved) ? saved : null;
  } catch {
    clearSession();
  }
}
