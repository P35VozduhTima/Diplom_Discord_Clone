import { useMutation } from '@tanstack/react-query';
import { login } from '@/api/auth';
import { AuthForm } from '@/components/AuthForm';
import { errorMessage } from '@/lib/errors';

export default function LoginPage() {
  const mutation = useMutation({
    mutationFn: (values: { nickname: string; password: string }) =>
      login(values.nickname, values.password),
  });

  return (
    <AuthForm
      title="Вход"
      submitLabel="Войти"
      switchText="Нет аккаунта?"
      switchLabel="Зарегистрироваться"
      switchTo="/register"
      passwordAutocomplete="current-password"
      pending={mutation.isPending}
      error={mutation.isError ? errorMessage(mutation.error) : undefined}
      onSubmit={(nickname, password) => mutation.mutate({ nickname, password })}
    />
  );
}
