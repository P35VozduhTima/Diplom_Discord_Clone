import { AuthForm } from '@/components/AuthForm';

export default function RegisterPage() {
  return (
    <AuthForm
      title="Регистрация"
      submitLabel="Создать аккаунт"
      switchText="Уже есть аккаунт?"
      switchLabel="Войти"
      switchTo="/login"
      passwordAutocomplete="new-password"
      onSubmit={() => undefined}
    />
  );
}
