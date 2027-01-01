import { Logger } from '@nestjs/common';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { TokenService } from '../auth/token.service';
import { ReadyPayload, ServerEvent } from './events';

export interface SocketData {
  userId: string;
  nickname: string;
}

@WebSocketGateway({ transports: ['websocket', 'polling'] })
export class RealtimeGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  server: Server;

  constructor(private readonly tokens: TokenService) {}

  afterInit(server: Server) {
    server.use(async (socket, next) => {
      const token = (socket.handshake.auth as { token?: unknown }).token;
      const payload = typeof token === 'string' ? await this.tokens.verifyAccess(token) : null;
      if (!payload) {
        next(new Error('UNAUTHORIZED'));
        return;
      }
      socket.data = { userId: payload.sub, nickname: payload.nickname } satisfies SocketData;
      next();
    });
  }

  async handleConnection(client: Socket) {
    const { userId } = client.data as SocketData;
    await client.join(`user:${userId}`);
    const payload: ReadyPayload = { socketId: client.id };
    client.emit(ServerEvent.Ready, payload);
    this.logger.log(`connected ${client.id} user ${userId}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`disconnected ${client.id}`);
  }
}
