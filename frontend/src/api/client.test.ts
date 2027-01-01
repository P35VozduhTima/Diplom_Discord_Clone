import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest, ApiError } from '@/api/client';
import { useAuthStore } from '@/stores/auth';

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

const unauthorized = () => json({ statusCode: 401, code: 'UNAUTHORIZED', message: 'x' }, 401);
const session = (token: string) => json({ accessToken: token, user: { id: '1', nickname: 'victoria' } });

describe('apiRequest', () => {
  beforeEach(() => {
    useAuthStore.setState({
      status: 'authenticated',
      accessToken: 'old',
      user: { id: '1', nickname: 'victoria' },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('добавляет заголовок Authorization', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ ok: true }));
    vi.stubGlobal('fetch', fetchMock);
    await apiRequest('/users/me');
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer old');
  });

  it('при 401 обновляет токен и повторяет запрос', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(unauthorized())
      .mockResolvedValueOnce(session('new'))
      .mockResolvedValueOnce(json({ id: '1' }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(apiRequest('/users/me')).resolves.toEqual({ id: '1' });
    expect(fetchMock.mock.calls[1][0]).toBe('/api/auth/refresh');
    const retry = fetchMock.mock.calls[2][1] as RequestInit;
    expect((retry.headers as Record<string, string>).Authorization).toBe('Bearer new');
    expect(useAuthStore.getState().accessToken).toBe('new');
  });

  it('параллельные запросы с 401 вызывают только один refresh', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === '/api/auth/refresh') {
        return session('new');
      }
      const auth = (init?.headers as Record<string, string>).Authorization;
      return auth === 'Bearer new' ? json({ ok: true }) : unauthorized();
    });
    vi.stubGlobal('fetch', fetchMock);
    await Promise.all([apiRequest('/a'), apiRequest('/b'), apiRequest('/c')]);
    const refreshCalls = fetchMock.mock.calls.filter(([url]) => url === '/api/auth/refresh');
    expect(refreshCalls).toHaveLength(1);
  });

  it('если refresh не удался, сессия сбрасывается и выбрасывается ошибка', async () => {
    const fetchMock = vi.fn().mockResolvedValue(unauthorized());
    vi.stubGlobal('fetch', fetchMock);
    await expect(apiRequest('/users/me')).rejects.toBeInstanceOf(ApiError);
    expect(useAuthStore.getState().status).toBe('guest');
    expect(useAuthStore.getState().accessToken).toBeNull();
  });
});
