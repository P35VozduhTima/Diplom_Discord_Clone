import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';
import { ApiException } from '../common/api-exception';
import { PrismaService } from '../prisma/prisma.service';
import { TokenService } from './token.service';

export interface PublicUser {
  id: string;
  nickname: string;
}

export interface Session {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
  user: PublicUser;
}

const REUSE_GRACE_MS = 10_000;

@Injectable()
export class AuthService {
  private dummyHash: Promise<string> | undefined;

  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
  ) {}

  async register(nickname: string, password: string): Promise<Session> {
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    let user: PublicUser;
    try {
      user = await this.prisma.user.create({
        data: { nickname, passwordHash },
        select: { id: true, nickname: true },
      });
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') {
        throw new ApiException(409, 'NICKNAME_TAKEN', 'Никнейм уже занят');
      }
      throw error;
    }
    return this.openSession(user);
  }

  async login(nickname: string, password: string): Promise<Session> {
    const user = await this.prisma.user.findUnique({ where: { nickname } });
    const hash = user?.passwordHash ?? (await this.getDummyHash());
    const valid = await argon2.verify(hash, password).catch(() => false);
    if (!user || !valid) {
      throw new ApiException(401, 'INVALID_CREDENTIALS', 'Неверный никнейм или пароль');
    }
    return this.openSession({ id: user.id, nickname: user.nickname });
  }

  async refresh(token: string | undefined): Promise<Session> {
    if (!token) {
      throw new ApiException(401, 'REFRESH_INVALID', 'Сессия недействительна');
    }
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: TokenService.hash(token) },
      include: { user: { select: { id: true, nickname: true } } },
    });
    if (!stored) {
      throw new ApiException(401, 'REFRESH_INVALID', 'Сессия недействительна');
    }
    if (stored.revokedAt) {
      if (Date.now() - stored.revokedAt.getTime() > REUSE_GRACE_MS) {
        await this.revokeAll(stored.userId);
      }
      throw new ApiException(401, 'REFRESH_INVALID', 'Сессия недействительна');
    }
    if (stored.expiresAt.getTime() <= Date.now()) {
      throw new ApiException(401, 'REFRESH_EXPIRED', 'Срок действия сессии истёк');
    }
    const claimed = await this.prisma.refreshToken.updateMany({
      where: { id: stored.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (claimed.count !== 1) {
      throw new ApiException(401, 'REFRESH_INVALID', 'Сессия недействительна');
    }
    return this.openSession(stored.user);
  }

  async logout(token: string | undefined): Promise<void> {
    if (!token) {
      return;
    }
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: TokenService.hash(token), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, nickname: true, createdAt: true },
    });
    if (!user) {
      throw new ApiException(401, 'UNAUTHORIZED', 'Требуется авторизация');
    }
    return { id: user.id, nickname: user.nickname, createdAt: user.createdAt };
  }

  private async openSession(user: PublicUser): Promise<Session> {
    const refresh = this.tokens.createRefresh();
    await this.prisma.refreshToken.create({
      data: { userId: user.id, tokenHash: refresh.hash, expiresAt: refresh.expiresAt },
    });
    return {
      accessToken: await this.tokens.signAccess(user),
      refreshToken: refresh.token,
      refreshExpiresAt: refresh.expiresAt,
      user,
    };
  }

  private revokeAll(userId: string) {
    return this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private getDummyHash(): Promise<string> {
    this.dummyHash ??= argon2.hash('dummy-password', { type: argon2.argon2id });
    return this.dummyHash;
  }
}
