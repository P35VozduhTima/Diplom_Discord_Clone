import { validateAuthForm } from './validation';

describe('validateAuthForm', () => {
  it('принимает корректные данные', () => {
    expect(validateAuthForm('victoria_1', 'password123')).toEqual({});
  });

  it('отклоняет короткий никнейм', () => {
    expect(validateAuthForm('ab', 'password123').nickname).toBeDefined();
  });

  it('отклоняет недопустимые символы в никнейме', () => {
    expect(validateAuthForm('user name', 'password123').nickname).toBeDefined();
  });

  it('отклоняет короткий пароль', () => {
    expect(validateAuthForm('victoria', '1234567').password).toBeDefined();
  });
});
