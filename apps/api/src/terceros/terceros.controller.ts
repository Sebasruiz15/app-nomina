// archivo: apps/api/src/terceros/terceros.controller.ts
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
import { ActualizarTerceroDto } from './dto/actualizar-tercero.dto.js';
import { CrearTerceroDto } from './dto/crear-tercero.dto.js';
import { TercerosService } from './terceros.service.js';

@ApiTags('Terceros')
@Controller('terceros')
export class TercerosController {
  constructor(private readonly tercerosService: TercerosService) {}

  @Post()
  @ApiOperation({ summary: 'Crear un tercero (persona natural o jurídica)' })
  @ApiBadRequestResponse({ description: 'Datos inválidos o faltan campos obligatorios según el tipo de persona' })
  @ApiConflictResponse({ description: 'Ya existe un tercero con ese tipo y número de documento en la empresa' })
  crear(@EmpresaActual() empresaId: string, @Body() dto: CrearTerceroDto) {
    return this.tercerosService.crear(empresaId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar terceros (paginado)' })
  @ApiQuery({ name: 'pagina', required: false, example: 1, description: 'Número de página, empieza en 1' })
  @ApiQuery({ name: 'limite', required: false, example: 20, description: 'Registros por página (máximo 100)' })
  @ApiBadRequestResponse({ description: 'pagina o limite no son números' })
  listar(
    @EmpresaActual() empresaId: string,
    @Query('pagina', new DefaultValuePipe(1), ParseIntPipe) pagina: number,
    @Query('limite', new DefaultValuePipe(20), ParseIntPipe) limite: number,
  ) {
    return this.tercerosService.listar(empresaId, pagina, limite);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un tercero por id' })
  @ApiBadRequestResponse({ description: 'El id no es un UUID válido' })
  @ApiNotFoundResponse({ description: 'El tercero no existe en esta empresa' })
  obtenerPorId(
    @EmpresaActual() empresaId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.tercerosService.obtenerPorId(empresaId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar datos del tercero (solo los campos enviados)' })
  @ApiBadRequestResponse({ description: 'Datos inválidos, body vacío, campos que no aplican al tipo de persona/documento, o se intentó cambiar el documento' })
  @ApiNotFoundResponse({ description: 'El tercero no existe en esta empresa' })
  actualizar(
    @EmpresaActual() empresaId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActualizarTerceroDto,
  ) {
    return this.tercerosService.actualizar(empresaId, id, dto);
  }

  @Patch(':id/desactivar')
  @ApiOperation({ summary: 'Desactivar un tercero' })
  @ApiBadRequestResponse({ description: 'El id no es un UUID válido' })
  @ApiNotFoundResponse({ description: 'El tercero no existe en esta empresa' })
  desactivar(
    @EmpresaActual() empresaId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.tercerosService.cambiarEstado(empresaId, id, false);
  }

  @Patch(':id/reactivar')
  @ApiOperation({ summary: 'Reactivar un tercero' })
  @ApiBadRequestResponse({ description: 'El id no es un UUID válido' })
  @ApiNotFoundResponse({ description: 'El tercero no existe en esta empresa' })
  reactivar(
    @EmpresaActual() empresaId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.tercerosService.cambiarEstado(empresaId, id, true);
  }
}