// archivo: apps/api/src/empleados/empleados.controller.ts
import {
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  Query,
  Patch,
} from '@nestjs/common';
import { EmpresaActual } from '../common/decorators/empresa-actual.decorator.js';
import { CrearEmpleadoDto } from './dto/crear-empleado.dto.js';
import { EmpleadosService } from './empleados.service.js';
import { ActualizarEmpleadoDto } from './dto/actualizar-empleado.dto.js';
import { RetirarEmpleadoDto } from './dto/retirar-empleado.dto.js';

@Controller('empleados')
export class EmpleadosController {
  constructor(private readonly empleadosService: EmpleadosService) {}

  @Post()
  crear(@EmpresaActual() empresaId: string, @Body() dto: CrearEmpleadoDto) {
    return this.empleadosService.crear(empresaId, dto);
  }

  @Get()
  listar(
    @EmpresaActual() empresaId: string,
    @Query('pagina', new DefaultValuePipe(1), ParseIntPipe) pagina: number,
    @Query('limite', new DefaultValuePipe(20), ParseIntPipe) limite: number,
  ) {
    return this.empleadosService.listar(empresaId, pagina, limite);
  }

  @Get(':id')
  obtenerPorId(
    @EmpresaActual() empresaId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.empleadosService.obtenerPorId(empresaId, id);
  }

  @Patch(':id')
  actualizar(
    @EmpresaActual() empresaId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActualizarEmpleadoDto,
  ) {
    return this.empleadosService.actualizar(empresaId, id, dto);
  }

  @Patch(':id/retirar')
  retirar(
    @EmpresaActual() empresaId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RetirarEmpleadoDto,
  ) {
    return this.empleadosService.retirar(empresaId, id, dto);
  }
}