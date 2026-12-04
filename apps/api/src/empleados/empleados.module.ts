import { Module } from '@nestjs/common';
import { EmpleadosService } from './empleados.service.js';
import { EmpleadosController } from './empleados.controller.js';

@Module({
  providers: [EmpleadosService],
  controllers: [EmpleadosController]
})
export class EmpleadosModule {}
