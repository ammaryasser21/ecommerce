import { Logger } from '@nestjs/common';
import {
  Ack,
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server } from 'socket.io';
import { RequireRoles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../common/enums/role.js';
import { tokenTypes } from '../../common/enums/token.js';
import type { IAuthSocket } from '../../common/interface/socket.interface.js';
import { RedisService } from '../../common/modules/redis/redis.service.js';
import { TokenService } from '../../common/service/token.service.js';
import { UserRepository } from '../../repository/user.repository.js';
import { RealtimeService } from './realtime.service.js';

@WebSocketGateway({
  namespace: '/',
  cors: {
    origin: '*',
  },
})
export class RealtimeGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  private server: Server;

  constructor(
    private readonly realtimeService: RealtimeService,
    private readonly tokenService: TokenService,
    private readonly redisService: RedisService,
    private readonly userRepository: UserRepository,
  ) {}

  afterInit(server: Server) {
    server.use(this.authorization);
    this.logger.log('WebSocket server initialized');
  }

  private authorization = async (
    socket: IAuthSocket,
    next: (err?: Error) => void,
  ) => {
    try {
      const rawAuth =
        (socket.handshake.auth?.token as string | undefined) ??
        socket.handshake.headers?.authorization;

      if (!rawAuth) {
        return next(new Error('Access token is required'));
      }

      const parts = rawAuth.trim().split(' ');
      const accessToken =
        parts.length === 2 && parts[0].toLowerCase() === 'bearer'
          ? parts[1]
          : parts[0];

      if (!accessToken) {
        return next(new Error('Invalid authorization header'));
      }

      const decoded = await this.tokenService.decodeToken(
        accessToken,
        tokenTypes.ACCESS,
      );

      const { id, jti, iat } = decoded;

      if (!id || !jti || !iat) {
        return next(new Error('Invalid access token'));
      }

      const revokedToken = await this.redisService.getToken({
        userId: id,
        tokenSigniture: jti,
      });

      if (revokedToken) {
        return next(new Error('Please login again'));
      }

      const user = await this.userRepository.findById(id);

      if (!user) {
        return next(new Error('User not found'));
      }

      if (user.changeCredentials) {
        const logoutTime = Math.floor(user.changeCredentials.getTime() / 1000);
        if (logoutTime >= iat) {
          return next(new Error('Please login again'));
        }
      }

      socket.user = user;
      socket.decoded = decoded;

      await this.redisService.setSocket(user._id.toString(), socket.id);

      next();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Socket error';
      this.logger.error(`Socket auth failed: ${message}`);
      next(new Error(message));
    }
  };

  handleConnection(socket: IAuthSocket) {
    this.logger.log(
      `Client connected: ${socket.id} (user: ${socket.user?._id?.toString() ?? 'unknown'})`,
    );
  }

  async handleDisconnect(socket: IAuthSocket) {
    this.logger.log(
      `Client disconnected: ${socket.id} (user: ${socket.user?._id?.toString() ?? 'unknown'})`,
    );

    if (socket.user?._id) {
      await this.redisService.deleteSocket(
        socket.user._id.toString(),
        socket.id,
      );
    }
  }

  @RequireRoles(Role.ADMIN, Role.USER)
  @SubscribeMessage('hello')
  handleHello(
    @MessageBody() body: string,
    @Ack() ack: (message: string) => void,
    @ConnectedSocket() client: IAuthSocket,
  ) {
    if (typeof ack === 'function') {
      ack('hello ack');
    }

    client.emit('hello', body);

    return this.realtimeService.getGreeting(body);
  }
}
