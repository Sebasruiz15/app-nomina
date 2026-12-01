// archivo: apps/api/src/terceros/terceros.controller.ts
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
  HttpCode,
} from '@nestjs/common';
import { EmpresaActual } from '../common/decorators/empresa-actual.decorator.js';
import { CrearTerceroDto } from './dto/crear-tercero.dto.js';
import { TercerosService } from './terceros.service.js';
import { ActualizarTerceroDto } from './dto/actualizar-tercero.dto.js';

@Controller('terceros')
export class TercerosController {
  constructor(private readonly tercerosService: TercerosService) {}

  @Post()
  crear(@EmpresaActual() empresaId: string, @Body() dto: CrearTerceroDto) {
    return this.tercerosService.crear(empresaId, dto);
  }

  @Get()
  listar(
    @EmpresaActual() empresaId: string,
    @Query('pagina', new DefaultValuePipe(1), ParseIntPipe) pagina: number,
    @Query('limite', new DefaultValuePipe(20), ParseIntPipe) limite: number,
  ) {
    return this.tercerosService.listar(empresaId, pagina, limite);
  }


  @Get(':id')
  obtenerPorId(
    @EmpresaActual() empresaId: string,
     @Param('id', ParseUUIDPipe) id: string,
     
  ) {
    return this.tercerosService.obtenerPorId(empresaId, id);
  }

 @Patch(':id')
  actualizar(
    @EmpresaActual() empresaId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActualizarTerceroDto,
  ) {
    return this.tercerosService.actualizar(empresaId, id, dto);
  }
 


  @Patch(':id/desactivar')
  @HttpCode(200)
  desactivar(
    @EmpresaActual() empresaId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.tercerosService.cambiarEstado(empresaId, id, false);
  }

  @Patch(':id/reactivar')
  @HttpCode(200)
  reactivar(
    @EmpresaActual() empresaId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.tercerosService.cambiarEstado(empresaId, id, true);
    }  
}