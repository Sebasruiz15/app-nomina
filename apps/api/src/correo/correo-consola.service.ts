// archivo: apps/api/src/correo/correo-consola.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { MensajeCorreo, ProveedorCorreo } from './proveedor-correo.js';

/** Solo para desarrollo: no envía nada, imprime el correo en la terminal. */
@Injectable()
export class CorreoConsolaService extends ProveedorCorreo {
  private readonly logger = new Logger('Correo');

  async enviar({ para, asunto, texto }: MensajeCorreo): Promise<void> {
    this.logger.log(`\nPara: ${para}\nAsunto: ${asunto}\n\n${texto}\n`);
  }
}