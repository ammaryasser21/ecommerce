
import { applyDecorators, UseInterceptors } from '@nestjs/common';
import { CacheInterceptor, CacheTTL } from '@nestjs/cache-manager';

export function Cache(ttlSeconds: number = 60) {
    return applyDecorators(
        UseInterceptors(CacheInterceptor),
        CacheTTL(ttlSeconds * 1000),
    );
}
