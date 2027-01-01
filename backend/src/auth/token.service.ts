import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'crypto';

export const ACCESS_TTL_SECONDS = 15 * 60;
export const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface AccessPayload {
  sub: string;
  nickname: string;
}

@Injectable()
export class TokenService {
  constructor(private readonly jwt: JwtService) {}

  signAccess(user: { id: string; nickname: string }): Promise<string> {
    const payload: AccessPayload = { sub: user.id, nickname: user.nickname };
    return this.jwt.signAsync(payload, { expiresIn: ACCESS_TTL_SECONDS });
  }

  async verifyAccess(token: string): Promise<AccessPayload | null> {
    try {
      return await this.jwt.verifyAsync<AccessPayload>(token);
    } catch {
      return null;
    }
  }

  createRefresh(): { token: string; hash: string; expiresAt: Date } {
    const token = randomBytes(48).toString('base64url');
    return { token, hash: TokenService.hash(token), expiresAt: new Date(Date.now() + REFRESH_TTL_MS) };
  }

  static hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
