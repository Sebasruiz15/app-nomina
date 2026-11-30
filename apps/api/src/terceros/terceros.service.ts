// archivo: apps/api/src/terceros/terceros.service.ts
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CrearTerceroDto } from './dto/crear-tercero.dto.js';

const LIMITE_MAXIMO = 100;

@Injectable()
export class TercerosService {
  constructor(private readonly prisma: PrismaService) {}

  async crear(empresaId: string, dto: CrearTerceroDto) {
    try {
      return await this.prisma.withEmpresa(empresaId, (tx) =>
        tx.tercero.create({
          data: {
            ...dto,
            // Solo un NIT lleva dígito de verificación
            digitoVerificacion:
              dto.tipoDocumento === 'NIT' ? dto.digitoVerificacion : null,
            empresaId,
          },
        }),
      );
    } catch (error) {
      // P2002 = violación de UNIQUE: documento ya registrado en la empresa
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Ya existe un tercero con ese tipo y número de documento',
        );
      }
      throw error; // lo demás lo maneja el AllExceptionsFilter
    }
  }

  async listar(empresaId: string, pagina = 1, limite = 20) {
    const take = Math.min(Math.max(limite, 1), LIMITE_MAXIMO);
    const skip = (Math.max(pagina, 1) - 1) * take;

    return this.prisma.withEmpresa(empresaId, async (tx) => {
      const [datos, total] = await Promise.all([
        tx.tercero.findMany({
          where: { activo: true },
          orderBy: { createdAt: 'desc' },
          take,
          skip,
        }),
        tx.tercero.count({ where: { activo: true } }),
      ]);
      return { datos, total, pagina: Math.max(pagina, 1), limite: take };
    });
  }

  async obtenerPorId(empresaId: string, id: string) {
    // No filtramos por empresaId: RLS solo deja ver los de la empresa actual.
    // Si es de otra empresa, para Postgres "no existe" -> 404 (no revelamos nada).
    const tercero = await this.prisma.withEmpresa(empresaId, (tx) =>
      tx.tercero.findUnique({ where: { id } }),
    );
    if (!tercero) {
      throw new NotFoundException('Tercero no encontrado');
    }
    return tercero;
  }
}