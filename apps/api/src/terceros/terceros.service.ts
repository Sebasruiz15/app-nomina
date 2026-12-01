// archivo: apps/api/src/terceros/terceros.service.ts
import { ConflictException, Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CrearTerceroDto } from './dto/crear-tercero.dto.js';
import { ActualizarTerceroDto } from './dto/actualizar-tercero.dto.js';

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

    async actualizar(empresaId: string, id: string, dto: ActualizarTerceroDto) {
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('No se envió ningún campo para actualizar');
    }
    

    // Leer y actualizar en la MISMA transacción (y bajo RLS)
    return this.prisma.withEmpresa(empresaId, async (tx) => {
      const actual = await tx.tercero.findUnique({ where: { id } });
      if (!actual) {
        throw new NotFoundException('Tercero no encontrado');
      }
      this.validarCoherencia(actual, dto);
      return tx.tercero.update({ where: { id }, data: dto });
    });
  }
    async cambiarEstado(empresaId: string, id: string, activo: boolean) {
    return this.prisma.withEmpresa(empresaId, async (tx) => {
      const actual = await tx.tercero.findUnique({ where: { id } });
      if (!actual) {
        throw new NotFoundException('Tercero no encontrado');
      }
      // Idempotente: si ya está en ese estado, no tocamos nada
      if (actual.activo === activo) {
        return actual;
      }
      return tx.tercero.update({ where: { id }, data: { activo } });
    });
  }

  // Las reglas que dependen del tipo se validan contra lo GUARDADO
  private validarCoherencia(
    actual: { tipoPersona: string; tipoDocumento: string },
    dto: ActualizarTerceroDto,
  ) {
    const viene = (campo: keyof ActualizarTerceroDto) => dto[campo] !== undefined;

    if (actual.tipoPersona === 'NATURAL' && viene('razonSocial')) {
      throw new BadRequestException('razonSocial solo aplica a persona jurídica');
    }
    if (
      actual.tipoPersona === 'JURIDICA' &&
      (['primerNombre', 'otrosNombres', 'primerApellido', 'segundoApellido'] as const).some(viene)
    ) {
      throw new BadRequestException('Los nombres y apellidos solo aplican a persona natural');
    }
    if (actual.tipoDocumento !== 'NIT' && viene('digitoVerificacion')) {
      throw new BadRequestException('digitoVerificacion solo aplica a NIT');
    }
  }
}
