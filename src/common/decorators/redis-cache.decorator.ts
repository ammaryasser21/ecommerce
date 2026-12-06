import { applyDecorators, SetMetadata, UseInterceptors } from '@nestjs/common';

import { RedisCacheInterceptor } from '../interceptors/redis-cache.interceptor.js';

import {
    CACHE_TTL_KEY,
    PERSONAL_CACHE_KEY,
} from '../constants/cache.constants.js';

export function RedisCache(ttlSeconds: number = 60) {
    return applyDecorators(
        SetMetadata(CACHE_TTL_KEY, ttlSeconds),
        UseInterceptors(RedisCacheInterceptor),
    );
}

export function PersonalCacheKey() {
    return SetMetadata(PERSONAL_CACHE_KEY, true);
}