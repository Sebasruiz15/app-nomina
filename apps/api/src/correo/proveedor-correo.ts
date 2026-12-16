// archivo: apps/api/src/correo/proveedor-correo.ts
export interface MensajeCorreo {
  para: string;
  asunto: string;
  texto: string;
  html?: string;
}

/** Contrato que cumple cualquier proveedor de correo (consola, Resend, SES...). */
export abstract class ProveedorCorreo {
  abstract enviar(mensaje: MensajeCorreo): Promise<void>;
}