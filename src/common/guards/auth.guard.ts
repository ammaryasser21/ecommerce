import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
    NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GqlExecutionContext } from '@nestjs/graphql';
import type { Request } from 'express';

import { RedisService } from '../modules/redis/redis.service.js';
import { tokenTypes } from '../enums/token.js';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import { TOKEN_TYPE_KEY } from '../decorators/token-type.decorator.js';
import { TokenService } from '../service/token.service.js';
import { UserRepository } from '../../repository/user.repository.js';
import type { IAuthSocket } from '../interface/socket.interface.js';

@Injectable()
export class AuthGuard implements CanActivate {

    constructor(
        private readonly tokenService: TokenService,
        private readonly userRepo: UserRepository,
        private readonly redisService: RedisService,
        private readonly reflector: Reflector,
    ) { }

    private getAuthContext(context: ExecutionContext): {
        type: 'http' | 'graphql' | 'ws';
        target: Request | IAuthSocket;
        authHeader?: string;
    } {
        switch (context.getType<string>()) {
            case 'http': {
                const req = context.switchToHttp().getRequest<Request>();
                return {
                    type: 'http',
                    target: req,
                    authHeader: req.headers?.authorization,
                };
            }

            case 'graphql': {
                const gqlContext = GqlExecutionContext.create(context).getContext();
                const req = gqlContext.req as Request;
                return {
                    type: 'graphql',
                    target: req,
                    authHeader: req?.headers?.authorization,
                };
            }

            case 'ws': {
                const client = context.switchToWs().getClient<IAuthSocket>();
                const authHeader =
                    (client.handshake.auth?.token as string | undefined) ??
                    client.handshake.headers?.authorization;
                return {
                    type: 'ws',
                    target: client,
                    authHeader,
                };
            }

            default:
                throw new UnauthorizedException('Unsupported execution context');
        }
    }

    async canActivate(context: ExecutionContext): Promise<boolean> {

        // Check if route is public
        const isPublic = this.reflector.getAllAndOverride<boolean>(
            IS_PUBLIC_KEY,
            [
                context.getHandler(),
                context.getClass(),
            ],
        );

        if (isPublic) return true;

        const requiredTokenType =
            this.reflector.getAllAndOverride<tokenTypes>(
                TOKEN_TYPE_KEY,
                [
                    context.getHandler(),
                    context.getClass(),
                ],
            ) ?? tokenTypes.ACCESS;

        // Get Request / Socket (HTTP / GraphQL / WS)
        const { type, target, authHeader } = this.getAuthContext(context);

        if (!authHeader) {
            throw new UnauthorizedException('Access Token is required');
        }

        const parts = authHeader.trim().split(' ');
        let accessToken: string | undefined;

        if (type === 'ws' && parts.length === 1) {
            accessToken = parts[0];
        } else {
            const [scheme, token, extra] = parts;
            if (scheme !== 'Bearer' || !token || extra !== undefined) {
                throw new UnauthorizedException(
                    'Authorization header must be: Bearer <token>',
                );
            }
            accessToken = token;
        }

        if (!accessToken) {
            throw new UnauthorizedException('Access Token is required');
        }

        // Verify Access Token
        const decoded = await this.tokenService.decodeToken(
            accessToken,
            requiredTokenType,
        );

        const { id, jti, iat } = decoded;

        if (!id || !jti || !iat) {
            throw new UnauthorizedException('Invalid access token');
        }

        // Check Token Revocation in Redis
        const revokedToken = await this.redisService.getToken({
            userId: id,
            tokenSigniture: jti,
        });

        if (revokedToken) {
            throw new UnauthorizedException('Please login again');
        }

        // Find User
        const user = await this.userRepo.findById(id);

        if (!user) {
            throw new NotFoundException('User not found');
        }

        // Check Credentials Change
        if (user.changeCredentials) {
            const logoutTime = Math.floor(
                user.changeCredentials.getTime() / 1000,
            );

            if (logoutTime >= iat) {
                throw new UnauthorizedException('Please login again');
            }
        }

        if (type === 'ws') {
            const client = target as IAuthSocket;
            client.user = user;
            client.decoded = decoded;
        } else {
            const request = target as Request;
            request.user = user;
            request.payload = decoded;
        }

        return true;
    }
}