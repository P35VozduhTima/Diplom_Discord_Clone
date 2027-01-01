import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { FakePrisma } from './support/fake-prisma';
import { createTestApp } from './support/test-app';

describe('здоровье сервиса', () => {
  let app: INestApplication;
  let prisma: FakePrisma;

  beforeEach(async () => {
    ({ app, prisma } = await createTestApp());
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /api/health возвращает 200', async () => {
    const response = await request(app.getHttpServer()).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
  });

  it('GET /api/health возвращает 503 без базы данных', async () => {
    prisma.$queryRaw.mockRejectedValue(new Error('down'));
    const response = await request(app.getHttpServer()).get('/api/health');
    expect(response.status).toBe(503);
  });
});
