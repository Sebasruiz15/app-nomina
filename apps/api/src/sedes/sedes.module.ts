// archivo: apps/api/src/sedes/sedes.module.ts
import { Module } from '@nestjs/common';
import { SedesController } from './sedes.controller.js';
import { SedesService } from './sedes.service.js';

// PrismaService es @Global: no hay que importarlo aquí
@Module({
  controllers: [SedesController],
  providers: [SedesService],
})
export class SedesModule {}