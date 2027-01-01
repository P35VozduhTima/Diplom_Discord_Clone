import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { GuestRoute, ProtectedRoute } from '@/components/RouteGuards';
import { useAuthStore } from '@/stores/auth';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<p>страница входа</p>} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route path="/app" element={<p>приложение</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('защита маршрутов', () => {
  it('неавторизованный пользователь попадает на экран входа', () => {
    useAuthStore.setState({ status: 'guest', accessToken: null, user: null });
    renderAt('/app');
    expect(screen.getByText('страница входа')).toBeInTheDocument();
  });

  it('авторизованный пользователь видит приложение', () => {
    useAuthStore.setState({ status: 'authenticated', accessToken: 't', user: { id: '1', nickname: 'a' } });
    renderAt('/app');
    expect(screen.getByText('приложение')).toBeInTheDocument();
  });

  it('авторизованный пользователь со страницы входа попадает в приложение', () => {
    useAuthStore.setState({ status: 'authenticated', accessToken: 't', user: { id: '1', nickname: 'a' } });
    renderAt('/login');
    expect(screen.getByText('приложение')).toBeInTheDocument();
  });

  it('пока сессия проверяется, показывается загрузка', () => {
    useAuthStore.setState({ status: 'loading', accessToken: null, user: null });
    renderAt('/app');
    expect(screen.getByText('Загрузка…')).toBeInTheDocument();
  });
});
