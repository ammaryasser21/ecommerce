import { Global, Module } from "@nestjs/common";
import { RedisModule } from "./redis/redis.module.js";
import { SecurityModule } from "./security/security.module.js";
import { JwtModule } from "@nestjs/jwt";
import { EmailModule } from "./email/email.module.js";
import { UserRepository } from "../../repository/user.repository.js";
import { TokenService } from "../service/token.service.js";
import { RedisService } from "./redis/redis.service.js";
import { SecurityService } from "./security/security.service.js";
import { UserModel } from "../../models/user.model.js";
import { EmailService } from "./email/email.service.js";
import { DatabaseModule } from "./mongoose.module.js";
import { AppCacheModule } from "./cache/cache.module.js";

@Global()
@Module({

  imports: [
    UserModel,
    RedisModule,
    SecurityModule,
    EmailModule,
    JwtModule,
    AppCacheModule
  ],

  providers: [
    UserRepository,
    TokenService,
    SecurityService,
  ],

exports: [
  UserRepository,
  TokenService,
  SecurityService,
  RedisModule,
  EmailModule,
  AppCacheModule
]

})
export class SharedModule { }