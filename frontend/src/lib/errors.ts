import { ApiError } from '@/api/client';

const MESSAGES: Record<string, string> = {
  NICKNAME_TAKEN: 'Этот никнейм уже занят',
  INVALID_CREDENTIALS: 'Неверный никнейм или пароль',
  VALIDATION_FAILED: 'Проверьте правильность введённых данных',
  RATE_LIMITED: 'Слишком много попыток, повторите позже',
};

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return MESSAGES[error.code] ?? 'Не удалось выполнить запрос, повторите позже';
  }
  return 'Нет связи с сервером';
}
