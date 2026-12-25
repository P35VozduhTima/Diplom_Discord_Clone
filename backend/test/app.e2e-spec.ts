import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AddressInfo } from 'net';
import request from 'supertest';
import { io, Socket } from 'socket.io-client';
import { HealthModule } from '../src/health/health.module';
import { RealtimeModule } from '../src/realtime/realtime.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { ServerEvent } from '../src/realtime/events';

describe('приложение', () => {
  let app: INestApplication;
  let queryRaw: jest.Mock;
  let client: Socket | undefined;

  beforeEach(async () => {
    queryRaw = jest.fn().mockResolvedValue([{ '?column?': 1 }]);
    const moduleRef = await Test.createTestingModule({
      imports: [HealthModule, RealtimeModule],
    })
      .useMocker((token) => {
        if (token === PrismaService) {
          return { $queryRaw: queryRaw };
        }
      })
      .compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.listen(0);
  });

  afterEach(async () => {
    client?.close();
    await app.close();
  });

  it('GET /api/health возвращает 200', async () => {
    const response = await request(app.getHttpServer()).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
  });

  it('GET /api/health возвращает 503 без базы данных', async () => {
    queryRaw.mockRejectedValue(new Error('down'));
    const response = await request(app.getHttpServer()).get('/api/health');
    expect(response.status).toBe(503);
  });

  it('клиент Socket.IO получает system:ready после подключения', async () => {
    const { port } = app.getHttpServer().address() as AddressInfo;
    client = io(`http://127.0.0.1:${port}`, { transports: ['websocket'] });
    const payload = await new Promise<{ socketId: string }>((resolve, reject) => {
      client!.on(ServerEvent.Ready, resolve);
      client!.on('connect_error', reject);
    });
    expect(payload.socketId).toBe(client.id);
  });
});
