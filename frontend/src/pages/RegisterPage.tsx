import { useMutation } from '@tanstack/react-query';
import { register } from '@/api/auth';
import { AuthForm } from '@/components/AuthForm';
import { errorMessage } from '@/lib/errors';

export default function RegisterPage() {
  const mutation = useMutation({
    mutationFn: (values: { nickname: string; password: string }) =>
      register(values.nickname, values.password),
  });

  return (
    <AuthForm
      title="Регистрация"
      submitLabel="Создать аккаунт"
      switchText="Уже есть аккаунт?"
      switchLabel="Войти"
      switchTo="/login"
      passwordAutocomplete="new-password"
      pending={mutation.isPending}
      error={mutation.isError ? errorMessage(mutation.error) : undefined}
      onSubmit={(nickname, password) => mutation.mutate({ nickname, password })}
    />
  );
}
