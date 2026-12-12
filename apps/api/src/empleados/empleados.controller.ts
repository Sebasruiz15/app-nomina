// archivo: apps/api/src/empleados/empleados.controller.ts
import {
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { EmpresaActual } from '../common/decorators/empresa-actual.decorator.js';
import { ActualizarEmpleadoDto } from './dto/actualizar-empleado.dto.js';
import { CrearEmpleadoDto } from './dto/crear-empleado.dto.js';
import { RetirarEmpleadoDto } from './dto/retirar-empleado.dto.js';
import { EmpleadosService } from './empleados.service.js';

@ApiTags('Empleados')
@Controller('empleados')
export class EmpleadosController {
  constructor(private readonly empleadosService: EmpleadosService) {}

  @Post()
  @ApiOperation({ summary: 'Vincular una persona como empleado de la empresa' })
  @ApiBadRequestResponse({ description: 'Datos inválidos, o sede/persona/EPS/AFP/cesantías que no existen en la empresa' })
  @ApiConflictResponse({ description: 'La persona ya es empleado de esta empresa' })
  crear(@EmpresaActual() empresaId: string, @Body() dto: CrearEmpleadoDto) {
    return this.empleadosService.crear(empresaId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar empleados (paginado)' })
  @ApiQuery({ name: 'pagina', required: false, example: 1, description: 'Número de página, empieza en 1' })
  @ApiQuery({ name: 'limite', required: false, example: 20, description: 'Registros por página' })
  @ApiBadRequestResponse({ description: 'pagina o limite no son números' })
  listar(
    @EmpresaActual() empresaId: string,
    @Query('pagina', new DefaultValuePipe(1), ParseIntPipe) pagina: number,
    @Query('limite', new DefaultValuePipe(20), ParseIntPipe) limite: number,
  ) {
    return this.empleadosService.listar(empresaId, pagina, limite);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un empleado por id' })
  @ApiBadRequestResponse({ description: 'El id no es un UUID válido' })
  @ApiNotFoundResponse({ description: 'El empleado no existe en esta empresa' })
  obtenerPorId(
    @EmpresaActual() empresaId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.empleadosService.obtenerPorId(empresaId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar datos del empleado (solo los campos enviados)' })
  @ApiBadRequestResponse({ description: 'Datos inválidos o referencias que no existen en la empresa' })
  @ApiNotFoundResponse({ description: 'El empleado no existe en esta empresa' })
  @ApiConflictResponse({ description: 'El empleado está retirado y no se puede modificar' })
  actualizar(
    @EmpresaActual() empresaId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActualizarEmpleadoDto,
  ) {
    return this.empleadosService.actualizar(empresaId, id, dto);
  }

  @Patch(':id/retirar')
  @ApiOperation({ summary: 'Retirar al empleado (fecha y motivo de retiro)' })
  @ApiBadRequestResponse({ description: 'Fecha o motivo inválidos, o fecha de retiro anterior a la de ingreso' })
  @ApiNotFoundResponse({ description: 'El empleado no existe en esta empresa' })
  @ApiConflictResponse({ description: 'El empleado ya estaba retirado' })
  retirar(
    @EmpresaActual() empresaId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RetirarEmpleadoDto,
  ) {
    return this.empleadosService.retirar(empresaId, id, dto);
  }
}