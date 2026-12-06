import {
    CallHandler,
    ExecutionContext,
    Injectable,
    NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GqlExecutionContext } from '@nestjs/graphql';
import { Observable, from, of } from 'rxjs';
import { catchError, map, mergeMap, switchMap } from 'rxjs/operators';
import type { Request } from 'express';

import { RedisService } from '../modules/redis/redis.service.js';
import {
    CACHE_TTL_KEY,
    PERSONAL_CACHE_KEY,
} from '../constants/cache.constants.js';

@Injectable()
export class RedisCacheInterceptor implements NestInterceptor {

    constructor(
        private readonly reflector: Reflector,
        private readonly redisService: RedisService,
    ) { }

    intercept(
        context: ExecutionContext,
        next: CallHandler,
    ): Observable<any> {
        let url = '';
        let user: any;

        switch (context.getType<string>()) {
            case 'http': {
                const request = context.switchToHttp().getRequest<Request>();
                if (request.method !== 'GET') return next.handle();

                url = request.originalUrl;
                user = request.user;
                break;
            }

            case 'graphql': {
                const gqlCtx = GqlExecutionContext.create(context);
                const info = gqlCtx.getInfo();
                const typename = info?.path?.typename;

                if (typename === 'Mutation') return next.handle();

                const key = info?.path?.key;
                const args = gqlCtx.getArgs();

                url = JSON.stringify({ key, typename, args });
                user = gqlCtx.getContext().req?.user;
                break;
            }

            case 'ws': {
                return next.handle();
            }

            default:
                return next.handle();
        }

        const ttl = this.reflector.getAllAndOverride<number>(
            CACHE_TTL_KEY,
            [context.getHandler(), context.getClass()],
        ) ?? 60;

        const isPersonal = this.reflector.getAllAndOverride<boolean>(
            PERSONAL_CACHE_KEY,
            [context.getHandler(), context.getClass()],
        ) ?? false;

        const userId = user?._id ?? user?.id;

        if (isPersonal && !userId) {
            return next.handle();
        }

        const cacheKey = this.redisService.cacheKey({
            url,
            isPersonal,
            userId: userId ? String(userId) : undefined,
        });

        return from(
            this.redisService.get({ key: cacheKey }),
        ).pipe(
            catchError(() => of(null)),
            switchMap((cachedData) => {
                if (cachedData !== null) return of(cachedData);

                return next.handle().pipe(
                    mergeMap((response) =>
                        from(
                            this.redisService.set({
                                key: cacheKey,
                                value: response,
                                ttl,
                            }),
                        ).pipe(
                            catchError(() => of(undefined)),
                            map(() => response),
                        ),
                    ),
                );
            }),
        );
    }
}