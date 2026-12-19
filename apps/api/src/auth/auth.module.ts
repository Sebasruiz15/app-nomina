// archivo: apps/api/src/auth/auth.module.ts
import { Module } from '@nestjs/common';
import { CorreoModule } from '../correo/correo.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { PasswordService } from './password.service.js';
import { TokenService } from './token.service.js';

@Module({
  imports: [CorreoModule],
  controllers: [AuthController],
  providers: [AuthService, PasswordService, TokenService],
})
export class AuthModule {}