import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ConfigModule } from '@nestjs/config';
import { UsersModule } from './modules/users/users.module.js';
import { ProductsModule } from './modules/products/products.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js';
import { DatabaseModule } from './common/modules/mongoose.module.js';
import { RedisModule } from './common/modules/redis/redis.module.js';
import { AuthorizeGuard } from './common/guards/authorization.guard.js';
import { AuthGuard } from './common/guards/auth.guard.js';
import { SharedModule } from './common/modules/shared.module.js';
import { TransformInterceptor } from './common/interceptors/transform.interceptor.js';
import { BrandModule } from './modules/brand/brand.module.js';
import { CategoryModule } from './modules/category/category.module.js';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'node:path';
import { CartModule } from './modules/cart/cart.module.js';
import { CouponModule } from './modules/coupon/coupon.module.js';
import { OrderModule } from './modules/order/order.module.js';
import { RealtimeModule } from './modules/realtime/realtime.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
      driver: ApolloDriver,
      graphiql: true, 
    }),
    DatabaseModule,
    UsersModule,
    ProductsModule,
    AuthModule,
    SharedModule,
    BrandModule,
    CategoryModule,
    CartModule,
    CouponModule,
    OrderModule,
    RealtimeModule
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: AuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: AuthorizeGuard,
    },
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformInterceptor,
    },
  ],
})
export class AppModule { }

