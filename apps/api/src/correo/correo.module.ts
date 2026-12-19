// archivo: apps/api/src/correo/correo.module.ts
import { Module } from '@nestjs/common';
import { ProveedorCorreo } from './proveedor-correo.js';
import { CorreoConsolaService } from './correo-consola.service.js';

@Module({
  providers: [
    // Quien pida ProveedorCorreo recibe la versión de consola (desarrollo)
    { provide: ProveedorCorreo, useClass: CorreoConsolaService },
  ],
  exports: [ProveedorCorreo],
})
export class CorreoModule {}