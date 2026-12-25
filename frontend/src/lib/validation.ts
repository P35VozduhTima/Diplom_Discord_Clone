export const NICKNAME_MIN = 3;
export const NICKNAME_MAX = 32;
export const PASSWORD_MIN = 8;

export interface AuthFormErrors {
  nickname?: string;
  password?: string;
}

export function validateAuthForm(nickname: string, password: string): AuthFormErrors {
  const errors: AuthFormErrors = {};
  const trimmed = nickname.trim();
  if (trimmed.length < NICKNAME_MIN || trimmed.length > NICKNAME_MAX) {
    errors.nickname = `Никнейм должен содержать от ${NICKNAME_MIN} до ${NICKNAME_MAX} символов`;
  } else if (!/^[\p{L}\p{N}_.-]+$/u.test(trimmed)) {
    errors.nickname = 'Допустимы буквы, цифры и символы _ . -';
  }
  if (password.length < PASSWORD_MIN) {
    errors.password = `Пароль должен содержать не менее ${PASSWORD_MIN} символов`;
  }
  return errors;
}
