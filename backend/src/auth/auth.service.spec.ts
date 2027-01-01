import { JwtService } from '@nestjs/jwt';
import { ApiException } from '../common/api-exception';
import { FakePrisma } from '../../test/support/fake-prisma';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';
import { TokenService } from './token.service';

describe('AuthService', () => {
  let prisma: FakePrisma;
  let service: AuthService;

  beforeEach(() => {
    prisma = new FakePrisma();
    const tokens = new TokenService(new JwtService({ secret: 'unit-test-secret-unit-test-secret-1' }));
    service = new AuthService(prisma as unknown as PrismaService, tokens);
  });

  it('регистрирует пользователя и создаёт refresh-токен', async () => {
    const session = await service.register('victoria', 'password123');
    expect(session.user.nickname).toBe('victoria');
    expect(prisma.tokens).toHaveLength(1);
    expect(prisma.tokens[0].tokenHash).not.toBe(session.refreshToken);
  });

  it('отклоняет занятый ник', async () => {
    await service.register('victoria', 'password123');
    await expect(service.register('victoria', 'another-pass')).rejects.toMatchObject({
      code: 'NICKNAME_TAKEN',
    });
  });

  it('отклоняет неизвестного пользователя и неверный пароль одинаково', async () => {
    await service.register('victoria', 'password123');
    await expect(service.login('nobody', 'password123')).rejects.toBeInstanceOf(ApiException);
    await expect(service.login('victoria', 'wrong-password')).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    });
  });

  it('ротация: старый refresh отзывается, новый работает', async () => {
    const first = await service.register('victoria', 'password123');
    const second = await service.refresh(first.refreshToken);
    expect(second.refreshToken).not.toBe(first.refreshToken);
    await expect(service.refresh(first.refreshToken)).rejects.toMatchObject({
      code: 'REFRESH_INVALID',
    });
    await expect(service.refresh(second.refreshToken)).resolves.toBeDefined();
  });

  it('повторное использование старого refresh после паузы отзывает все сессии', async () => {
    const first = await service.register('victoria', 'password123');
    const second = await service.refresh(first.refreshToken);
    prisma.tokens.find((t) => t.revokedAt)!.revokedAt = new Date(Date.now() - 60_000);
    await expect(service.refresh(first.refreshToken)).rejects.toBeDefined();
    await expect(service.refresh(second.refreshToken)).rejects.toMatchObject({
      code: 'REFRESH_INVALID',
    });
  });

  it('просроченный refresh отклоняется', async () => {
    const session = await service.register('victoria', 'password123');
    prisma.tokens[0].expiresAt = new Date(Date.now() - 1000);
    await expect(service.refresh(session.refreshToken)).rejects.toMatchObject({
      code: 'REFRESH_EXPIRED',
    });
  });
});
