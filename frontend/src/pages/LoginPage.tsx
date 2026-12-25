import { AuthForm } from '@/components/AuthForm';

export default function LoginPage() {
  return (
    <AuthForm
      title="Вход"
      submitLabel="Войти"
      switchText="Нет аккаунта?"
      switchLabel="Зарегистрироваться"
      switchTo="/register"
      passwordAutocomplete="current-password"
      onSubmit={() => undefined}
    />
  );
}
