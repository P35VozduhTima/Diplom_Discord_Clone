import { INestApplication } from '@nestjs/common';
import { AddressInfo } from 'net';
import request from 'supertest';
import { io, Socket } from 'socket.io-client';
import { RealtimeGateway } from '../src/realtime/realtime.gateway';
import { FakePrisma } from './support/fake-prisma';
import { createTestApp } from './support/test-app';

const redisUrl = process.env.TEST_REDIS_URL;
const suite = redisUrl ? describe : describe.skip;

suite('Redis-адаптер Socket.IO', () => {
  let first: INestApplication;
  let second: INestApplication;
  let client: Socket | undefined;

  beforeEach(async () => {
    const prisma = new FakePrisma();
    ({ app: first } = await createTestApp({ redisUrl, prisma }));
    ({ app: second } = await createTestApp({ redisUrl, prisma }));
  });

  afterEach(async () => {
    client?.close();
    await first.close();
    await second.close();
  });

  it('событие, отправленное одним экземпляром, доходит до клиента на другом', async () => {
    const registered = await request(first.getHttpServer())
      .post('/api/auth/register')
      .send({ nickname: 'victoria', password: 'password123' });
    const port = (second.getHttpServer().address() as AddressInfo).port;
    client = io(`http://127.0.0.1:${port}`, {
      transports: ['websocket'],
      reconnection: false,
      auth: { token: registered.body.accessToken },
    });
    await new Promise<void>((resolve, reject) => {
      client!.on('system:ready', () => resolve());
      client!.on('connect_error', reject);
    });
    const received = new Promise<string>((resolve) => client!.on('ping:test', resolve));
    first
      .get(RealtimeGateway)
      .server.to(`user:${registered.body.user.id}`)
      .emit('ping:test', 'ok');
    await expect(received).resolves.toBe('ok');
  });
});
