// archivo: apps/api/src/prisma/prisma.service.ts
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Tipo del cliente dentro de una transacción.
export type TxClient = Parameters<Parameters<PrismaClient['$transaction']>[0]>[0];

/** Falla rápido con un error claro si el valor no es un UUID. */
function validarUuid(valor: string, nombre: string): void {
  if (!UUID_REGEX.test(valor)) {
    throw new Error(`${nombre} inválido`);
  }
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    const url = process.env['DATABASE_URL'];
    if (!url) throw new Error('Falta DATABASE_URL en el .env de la raíz');
    super({ adapter: new PrismaPg({ connectionString: url }) });
  }

  async onModuleInit(): Promise<void> {
    await this.$queryRaw`SELECT 1`;
    this.logger.log('Conectado a PostgreSQL como usuario de la aplicación');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  /**
   * Ejecuta `fn` dentro de una transacción con app.empresa_id fijado.
   * RLS garantiza que solo se vean y modifiquen datos de esa empresa.
   */
  async withEmpresa<T>(empresaId: string, fn: (tx: TxClient) => Promise<T>): Promise<T> {
    validarUuid(empresaId, 'empresaId');
    return this.$transaction(async (tx) => {
      // set_config(..., true) = SET LOCAL, pero acepta parámetros (sin inyección SQL)
      await tx.$executeRaw`SELECT set_config('app.empresa_id', ${empresaId}, true)`;
      return fn(tx);
    });
  }

  /**
   * Igual que withEmpresa, pero fija app.usuario_id.
   * Para el login y el selector de empresa, cuando aún no hay empresa activa.
   * La policy de usuario_empresa deja ver solo las filas de ese usuario.
   */
  async withUsuario<T>(usuarioId: string, fn: (tx: TxClient) => Promise<T>): Promise<T> {
    validarUuid(usuarioId, 'usuarioId');
    return this.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.usuario_id', ${usuarioId}, true)`;
      return fn(tx);
    });
  }
}