import { INestApplication } from '@nestjs/common';
import { AddressInfo } from 'net';
import request from 'supertest';
import { io, Socket } from 'socket.io-client';
import { ServerEvent } from '../src/realtime/events';
import { FakePrisma } from './support/fake-prisma';
import { createTestApp } from './support/test-app';

function refreshCookie(response: request.Response): string {
  const cookies = response.headers['set-cookie'] as unknown as string[];
  return cookies.find((c) => c.startsWith('refresh_token='))!.split(';')[0];
}

describe('аутентификация', () => {
  let app: INestApplication;
  let prisma: FakePrisma;
  let client: Socket | undefined;

  const credentials = { nickname: 'victoria', password: 'password123' };

  beforeEach(async () => {
    ({ app, prisma } = await createTestApp());
  });

  afterEach(async () => {
    client?.close();
    client = undefined;
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  it('регистрация возвращает токен и cookie httpOnly, пароль хранится хэшем', async () => {
    const response = await http().post('/api/auth/register').send(credentials);
    expect(response.status).toBe(201);
    expect(response.body.accessToken).toEqual(expect.any(String));
    expect(response.body.user.nickname).toBe('victoria');
    const cookie = (response.headers['set-cookie'] as unknown as string[])[0];
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Path=/api/auth');
    expect(prisma.users[0].passwordHash).toMatch(/^\$argon2id\$/);
    expect(prisma.users[0].passwordHash).not.toContain('password123');
  });

  it('повторный ник возвращает 409 с кодом NICKNAME_TAKEN', async () => {
    await http().post('/api/auth/register').send(credentials);
    const response = await http().post('/api/auth/register').send(credentials);
    expect(response.status).toBe(409);
    expect(response.body.code).toBe('NICKNAME_TAKEN');
  });

  it('некорректные данные возвращают 400 с кодом VALIDATION_FAILED', async () => {
    const response = await http().post('/api/auth/register').send({ nickname: 'a', password: '1' });
    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_FAILED');
  });

  it('вход с неверным паролем возвращает 401', async () => {
    await http().post('/api/auth/register').send(credentials);
    const response = await http()
      .post('/api/auth/login')
      .send({ nickname: 'victoria', password: 'wrong-password' });
    expect(response.status).toBe(401);
    expect(response.body.code).toBe('INVALID_CREDENTIALS');
  });

  it('GET /api/users/me требует токен и возвращает профиль', async () => {
    const denied = await http().get('/api/users/me');
    expect(denied.status).toBe(401);
    const login = await http().post('/api/auth/register').send(credentials);
    const me = await http()
      .get('/api/users/me')
      .set('Authorization', `Bearer ${login.body.accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.nickname).toBe('victoria');
    expect(me.body.passwordHash).toBeUndefined();
  });

  it('refresh выдаёт новую пару, старый refresh больше не работает', async () => {
    const registered = await http().post('/api/auth/register').send(credentials);
    const oldCookie = refreshCookie(registered);

    const refreshed = await http().post('/api/auth/refresh').set('Cookie', oldCookie);
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.accessToken).toEqual(expect.any(String));
    expect(refreshCookie(refreshed)).not.toBe(oldCookie);

    const replay = await http().post('/api/auth/refresh').set('Cookie', oldCookie);
    expect(replay.status).toBe(401);
  });

  it('после выхода refresh недействителен', async () => {
    const registered = await http().post('/api/auth/register').send(credentials);
    const cookie = refreshCookie(registered);
    const logout = await http().post('/api/auth/logout').set('Cookie', cookie);
    expect(logout.status).toBe(204);
    const refreshed = await http().post('/api/auth/refresh').set('Cookie', cookie);
    expect(refreshed.status).toBe(401);
  });

  it('refresh без cookie возвращает 401', async () => {
    const response = await http().post('/api/auth/refresh');
    expect(response.status).toBe(401);
  });

  describe('Socket.IO', () => {
    const url = () => `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;

    it('подключение без токена отклоняется', async () => {
      client = io(url(), { transports: ['websocket'], reconnection: false });
      const error = await new Promise<Error>((resolve) => client!.on('connect_error', resolve));
      expect(error.message).toBe('UNAUTHORIZED');
    });

    it('подключение с неверным токеном отклоняется', async () => {
      client = io(url(), { transports: ['websocket'], reconnection: false, auth: { token: 'x' } });
      const error = await new Promise<Error>((resolve) => client!.on('connect_error', resolve));
      expect(error.message).toBe('UNAUTHORIZED');
    });

    it('подключение с верным токеном получает system:ready', async () => {
      const registered = await http().post('/api/auth/register').send(credentials);
      client = io(url(), {
        transports: ['websocket'],
        reconnection: false,
        auth: { token: registered.body.accessToken },
      });
      const payload = await new Promise<{ socketId: string }>((resolve, reject) => {
        client!.on(ServerEvent.Ready, resolve);
        client!.on('connect_error', reject);
      });
      expect(payload.socketId).toBe(client.id);
    });
  });
});
