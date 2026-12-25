import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from '@/pages/LoginPage';

function renderLogin() {
  return render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>,
  );
}

describe('форма входа', () => {
  it('показывает ошибки при пустых полях', () => {
    renderLogin();
    fireEvent.click(screen.getByRole('button', { name: 'Войти' }));
    expect(screen.getByText(/Никнейм должен содержать/)).toBeInTheDocument();
    expect(screen.getByText(/Пароль должен содержать/)).toBeInTheDocument();
  });

  it('не показывает ошибок при корректных данных', () => {
    renderLogin();
    fireEvent.change(screen.getByLabelText('Никнейм'), { target: { value: 'victoria' } });
    fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Войти' }));
    expect(screen.queryByText(/должен содержать/)).not.toBeInTheDocument();
  });
});
