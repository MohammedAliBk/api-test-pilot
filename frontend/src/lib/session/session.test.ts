import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE } from './sessionCookie';

const SESSION = {
  user: { id: '1', email: 'dev@example.com', displayName: 'منى' },
  token: 'secret-token',
};

/** A fresh copy of the module, like a page reload. */
async function reload() {
  vi.resetModules();
  return import('./session');
}

beforeEach(async () => {
  localStorage.clear();
  (await reload()).clearSession();
});

describe('session', () => {
  it('survives a reload and never saves plain text', async () => {
    await (await reload()).setSession(SESSION);
    expect(document.cookie).toContain(`${SESSION_COOKIE}=`);
    expect(document.cookie).not.toMatch(/secret-token|dev@example\.com/);
    expect(localStorage).toHaveLength(0);

    const next = await reload();
    expect(next.getSession()).toBeNull();
    await next.restoreSession();
    expect(next.getSession()).toEqual(SESSION);
  });

  it('writes a different cookie every time', async () => {
    const session = await reload();
    await session.setSession(SESSION);
    const first = document.cookie;
    await session.setSession(SESSION);
    expect(document.cookie).not.toBe(first);
  });

  it('drops a cookie that was changed', async () => {
    await (await reload()).setSession(SESSION);
    const value = document.cookie.split('=')[1];
    document.cookie = `${SESSION_COOKIE}=${value[0] === 'A' ? 'B' : 'A'}${value.slice(1)}; Path=/`;

    const next = await reload();
    await next.restoreSession();
    expect(next.getSession()).toBeNull();
    expect(document.cookie).toBe('');
  });

  it('stays signed out when the sign-out comes before the save ends', async () => {
    const session = await reload();
    const saving = session.setSession(SESSION);
    session.clearSession();
    await saving;
    expect(session.getSession()).toBeNull();
    expect(document.cookie).toBe('');
  });

  it('moves a plain-text session of an earlier version into the cookie', async () => {
    localStorage.setItem('api_test_pilot_user', JSON.stringify(SESSION.user));
    localStorage.setItem('api_test_pilot_token', SESSION.token);
    const session = await reload();
    await session.restoreSession();
    expect(session.getSession()).toEqual(SESSION);
    expect(localStorage).toHaveLength(0);
    expect(document.cookie).toContain(`${SESSION_COOKIE}=`);
  });

  it('saves nothing when the browser cannot encrypt', async () => {
    const session = await reload();
    const failing = vi.spyOn(crypto.subtle, 'encrypt').mockRejectedValue(new Error('no'));
    await session.setSession(SESSION);
    failing.mockRestore();
    expect(session.getSession()).toEqual(SESSION);
    expect(document.cookie).toBe('');
  });
});
