import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';
import { PrismaService } from '../../src/prisma/prisma.service';
import { RedisIoAdapter } from '../../src/realtime/redis-io.adapter';
import { FakePrisma } from './fake-prisma';

export async function createTestApp(options: { redisUrl?: string; prisma?: FakePrisma } = {}): Promise<{ app: INestApplication; prisma: FakePrisma }> {
  const prisma = options.prisma ?? new FakePrisma();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue(prisma)
    .compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  if (options.redisUrl) {
    const adapter = new RedisIoAdapter(app);
    adapter.connect(options.redisUrl);
    app.useWebSocketAdapter(adapter);
  }
  await app.listen(0);
  return { app, prisma };
}
