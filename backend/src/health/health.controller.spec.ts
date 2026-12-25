import { ServiceUnavailableException } from '@nestjs/common';
import { HealthController } from './health.controller';
import { PrismaService } from '../prisma/prisma.service';

describe('HealthController', () => {
  const build = (queryRaw: jest.Mock) =>
    new HealthController({ $queryRaw: queryRaw } as unknown as PrismaService);

  it('возвращает ok при доступной базе данных', async () => {
    const controller = build(jest.fn().mockResolvedValue([{ '?column?': 1 }]));
    await expect(controller.check()).resolves.toMatchObject({ status: 'ok', database: 'up' });
  });

  it('возвращает 503 при недоступной базе данных', async () => {
    const controller = build(jest.fn().mockRejectedValue(new Error('connection refused')));
    await expect(controller.check()).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
