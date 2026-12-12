// archivo: apps/api/src/sedes/sedes.controller.ts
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
import { ActualizarSedeDto } from './dto/actualizar-sede.dto.js';
import { CrearSedeDto } from './dto/crear-sede.dto.js';
import { SedesService } from './sedes.service.js';

@ApiTags('Sedes')
@Controller('sedes')
export class SedesController {
  constructor(private readonly sedesService: SedesService) {}

  @Post()
  @ApiOperation({ summary: 'Crear una sede (la primera de la empresa queda como principal)' })
  @ApiBadRequestResponse({ description: 'Datos inválidos' })
  @ApiConflictResponse({ description: 'Ya existe una sede con ese nombre en la empresa' })
  crear(@EmpresaActual() empresaId: string, @Body() dto: CrearSedeDto) {
    return this.sedesService.crear(empresaId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar sedes activas (la principal primero)' })
  @ApiQuery({ name: 'pagina', required: false, example: 1, description: 'Número de página, empieza en 1' })
  @ApiQuery({ name: 'limite', required: false, example: 20, description: 'Registros por página (máximo 100)' })
  @ApiBadRequestResponse({ description: 'pagina o limite no son números' })
  listar(
    @EmpresaActual() empresaId: string,
    @Query('pagina', new DefaultValuePipe(1), ParseIntPipe) pagina: number,
    @Query('limite', new DefaultValuePipe(20), ParseIntPipe) limite: number,
  ) {
    return this.sedesService.listar(empresaId, pagina, limite);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener una sede por id' })
  @ApiBadRequestResponse({ description: 'El id no es un UUID válido' })
  @ApiNotFoundResponse({ description: 'La sede no existe en esta empresa' })
  obtenerPorId(@EmpresaActual() empresaId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.sedesService.obtenerPorId(empresaId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar datos de la sede (solo los campos enviados)' })
  @ApiBadRequestResponse({ description: 'Datos inválidos o body vacío' })
  @ApiNotFoundResponse({ description: 'La sede no existe en esta empresa' })
  @ApiConflictResponse({ description: 'Ya existe una sede con ese nombre en la empresa' })
  actualizar(
    @EmpresaActual() empresaId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActualizarSedeDto,
  ) {
    return this.sedesService.actualizar(empresaId, id, dto);
  }

  @Patch(':id/principal')
  @ApiOperation({ summary: 'Marcar como sede principal (la anterior deja de serlo)' })
  @ApiBadRequestResponse({ description: 'El id no es un UUID válido' })
  @ApiNotFoundResponse({ description: 'La sede no existe en esta empresa' })
  @ApiConflictResponse({ description: 'La sede está inactiva' })
  marcarPrincipal(@EmpresaActual() empresaId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.sedesService.marcarPrincipal(empresaId, id);
  }

  @Patch(':id/desactivar')
  @ApiOperation({ summary: 'Desactivar una sede' })
  @ApiBadRequestResponse({ description: 'El id no es un UUID válido' })
  @ApiNotFoundResponse({ description: 'La sede no existe en esta empresa' })
  @ApiConflictResponse({ description: 'Es la sede principal o tiene empleados activos' })
  desactivar(@EmpresaActual() empresaId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.sedesService.cambiarEstado(empresaId, id, false);
  }

  @Patch(':id/reactivar')
  @ApiOperation({ summary: 'Reactivar una sede' })
  @ApiBadRequestResponse({ description: 'El id no es un UUID válido' })
  @ApiNotFoundResponse({ description: 'La sede no existe en esta empresa' })
  reactivar(@EmpresaActual() empresaId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.sedesService.cambiarEstado(empresaId, id, true);
  }
}