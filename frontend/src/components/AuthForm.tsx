import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { validateAuthForm, type AuthFormErrors } from '@/lib/validation';

interface AuthFormProps {
  title: string;
  submitLabel: string;
  switchText: string;
  switchLabel: string;
  switchTo: string;
  passwordAutocomplete: 'current-password' | 'new-password';
  pending?: boolean;
  error?: string;
  onSubmit: (nickname: string, password: string) => void;
}

export function AuthForm({
  title,
  submitLabel,
  switchText,
  switchLabel,
  switchTo,
  passwordAutocomplete,
  pending = false,
  error,
  onSubmit,
}: AuthFormProps) {
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<AuthFormErrors>({});

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const result = validateAuthForm(nickname, password);
    setErrors(result);
    if (Object.keys(result).length === 0) {
      onSubmit(nickname.trim(), password);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="nickname">Никнейм</Label>
        <Input
          id="nickname"
          autoComplete="username"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          aria-invalid={Boolean(errors.nickname)}
        />
        {errors.nickname && <p className="text-xs text-red-600">{errors.nickname}</p>}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">Пароль</Label>
        <Input
          id="password"
          type="password"
          autoComplete={passwordAutocomplete}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={Boolean(errors.password)}
        />
        {errors.password && <p className="text-xs text-red-600">{errors.password}</p>}
      </div>
      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {submitLabel}
      </Button>
      <p className="text-center text-sm text-slate-600">
        {switchText}{' '}
        <Link to={switchTo} className="text-indigo-600 hover:underline">
          {switchLabel}
        </Link>
      </p>
    </form>
  );
}
