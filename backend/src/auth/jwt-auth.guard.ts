import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Request } from 'express';
import { ApiException } from '../common/api-exception';
import { AccessPayload, TokenService } from './token.service';

export interface AuthenticatedRequest extends Request {
  user: AccessPayload;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly tokens: TokenService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');
    const payload = scheme === 'Bearer' && token ? await this.tokens.verifyAccess(token) : null;
    if (!payload) {
      throw new ApiException(401, 'UNAUTHORIZED', 'Требуется авторизация');
    }
    request.user = payload;
    return true;
  }
}
