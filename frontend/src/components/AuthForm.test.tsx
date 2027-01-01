import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LoginPage from '@/pages/LoginPage';
import { useAuthStore } from '@/stores/auth';

function renderLogin() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function fillAndSubmit() {
  fireEvent.change(screen.getByLabelText('Никнейм'), { target: { value: 'victoria' } });
  fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: 'password123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Войти' }));
}

describe('форма входа', () => {
  beforeEach(() => {
    useAuthStore.setState({ status: 'guest', accessToken: null, user: null });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('показывает ошибки при пустых полях и не обращается к серверу', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    renderLogin();
    fireEvent.click(screen.getByRole('button', { name: 'Войти' }));
    expect(screen.getByText(/Никнейм должен содержать/)).toBeInTheDocument();
    expect(screen.getByText(/Пароль должен содержать/)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('при успешном входе сохраняет сессию', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ accessToken: 'token-1', user: { id: '1', nickname: 'victoria' } }), {
          status: 200,
        }),
      ),
    );
    renderLogin();
    fillAndSubmit();
    await waitFor(() => expect(useAuthStore.getState().status).toBe('authenticated'));
    expect(useAuthStore.getState().accessToken).toBe('token-1');
  });

  it('показывает ошибку сервера по коду', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ statusCode: 401, code: 'INVALID_CREDENTIALS', message: 'x' }),
          { status: 401 },
        ),
      ),
    );
    renderLogin();
    fillAndSubmit();
    expect(await screen.findByRole('alert')).toHaveTextContent('Неверный никнейм или пароль');
  });
});
