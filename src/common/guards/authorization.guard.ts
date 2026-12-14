import {
    CanActivate,
    ExecutionContext,
    Injectable,
    ForbiddenException,
    UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GqlExecutionContext } from '@nestjs/graphql';
import type { Request } from 'express';

import { ROLES_KEY } from '../decorators/roles.decorator.js';
import { Role } from '../enums/role.js';
import type { IUser } from '../interface/user.interface.js';
import type { IAuthSocket } from '../interface/socket.interface.js';

@Injectable()
export class AuthorizeGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) {}

    private getUser(context: ExecutionContext): IUser | undefined {
        switch (context.getType<string>()) {
            case 'http':
                return context.switchToHttp().getRequest<Request>().user;

            case 'graphql': {
                const gqlContext = GqlExecutionContext.create(context).getContext();
                return (gqlContext.req as Request | undefined)?.user;
            }

            case 'ws':
                return context.switchToWs().getClient<IAuthSocket>().user;

            default:
                throw new UnauthorizedException('Unsupported execution context');
        }
    }

    canActivate(context: ExecutionContext): boolean {
        const requiredRoles = this.reflector.getAllAndOverride<Role[]>(
            ROLES_KEY,
            [context.getHandler(), context.getClass()],
        );

        if (!requiredRoles || requiredRoles.length === 0) {
            return true;
        }

        const user = this.getUser(context);

        if (!user) {
            throw new UnauthorizedException('Authentication required');
        }

        if (!user.role || !requiredRoles.includes(user.role)) {
            throw new ForbiddenException(
                'You are not allowed to access this resource',
            );
        }

        return true;
    }
}
