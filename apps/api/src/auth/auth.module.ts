// archivo: apps/api/src/auth/auth.module.ts
import { Module } from '@nestjs/common';
import { PasswordService } from './password.service.js';

@Module({
  providers: [PasswordService],
})
export class AuthModule {}