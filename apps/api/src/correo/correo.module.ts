// archivo: apps/api/src/correo/correo.module.ts
import { Module } from '@nestjs/common';
import { CorreoConsolaService } from './correo-consola.service.js';
import { ProveedorCorreo } from './proveedor-correo.js';

@Module({
  providers: [{ provide: ProveedorCorreo, useClass: CorreoConsolaService }],
  exports: [ProveedorCorreo],
})
export class CorreoModule {}