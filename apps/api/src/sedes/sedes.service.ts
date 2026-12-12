// archivo: apps/api/src/sedes/sedes.service.ts
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ActualizarSedeDto } from './dto/actualizar-sede.dto.js';
import { CrearSedeDto } from './dto/crear-sede.dto.js';

const LIMITE_MAXIMO = 100;

@Injectable()
export class SedesService {
  constructor(private readonly prisma: PrismaService) {}

  async crear(empresaId: string, dto: CrearSedeDto) {
    return this.conNombreUnico(() =>
      this.prisma.withEmpresa(empresaId, async (tx) => {
        // Regla 1: si la empresa aún no tiene principal, esta lo será
        const hayPrincipal = (await tx.sede.count({ where: { esPrincipal: true } })) > 0;
        const esPrincipal = dto.esPrincipal === true || !hayPrincipal;

        // Regla 2: quitar la marca a la actual ANTES de crear la nueva
        if (esPrincipal && hayPrincipal) {
          await tx.sede.updateMany({ where: { esPrincipal: true }, data: { esPrincipal: false } });
        }

        return tx.sede.create({
          data: {
            empresaId,
            nombre: dto.nombre,
            direccion: dto.direccion,
            municipioCodigo: dto.municipioCodigo,
            cajaCompensacionCodigo: dto.cajaCompensacionCodigo,
            esPrincipal,
          },
        });
      }),
    );
  }

  async listar(empresaId: string, pagina = 1, limite = 20) {
    const take = Math.min(Math.max(limite, 1), LIMITE_MAXIMO);
    const skip = (Math.max(pagina, 1) - 1) * take;

    return this.prisma.withEmpresa(empresaId, async (tx) => {
      const [datos, total] = await Promise.all([
        tx.sede.findMany({
          where: { activa: true },
          // La principal primero, luego por nombre
          orderBy: [{ esPrincipal: 'desc' }, { nombre: 'asc' }],
          take,
          skip,
        }),
        tx.sede.count({ where: { activa: true } }),
      ]);
      return { datos, total, pagina: Math.max(pagina, 1), limite: take };
    });
  }

  async obtenerPorId(empresaId: string, id: string) {
    // RLS: si es de otra empresa, para Postgres "no existe" -> 404
    const sede = await this.prisma.withEmpresa(empresaId, (tx) =>
      tx.sede.findUnique({ where: { id } }),
    );
    if (!sede) {
      throw new NotFoundException('Sede no encontrada');
    }
    return sede;
  }

  async actualizar(empresaId: string, id: string, dto: ActualizarSedeDto) {
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('No se envió ningún campo para actualizar');
    }

    return this.conNombreUnico(() =>
      this.prisma.withEmpresa(empresaId, async (tx) => {
        await this.buscarOFallar(tx, id);
        return tx.sede.update({ where: { id }, data: dto });
      }),
    );
  }

  async marcarPrincipal(empresaId: string, id: string) {
    return this.prisma.withEmpresa(empresaId, async (tx) => {
      const sede = await this.buscarOFallar(tx, id);
      if (!sede.activa) {
        throw new ConflictException('Una sede inactiva no puede ser la principal');
      }
      // Idempotente: si ya es la principal, no hay nada que hacer
      if (sede.esPrincipal) {
        return sede;
      }
      // Regla 2: primero quitar, después poner (el índice único lo exige)
      await tx.sede.updateMany({ where: { esPrincipal: true }, data: { esPrincipal: false } });
      return tx.sede.update({ where: { id }, data: { esPrincipal: true } });
    });
  }

  async cambiarEstado(empresaId: string, id: string, activa: boolean) {
    return this.prisma.withEmpresa(empresaId, async (tx) => {
      const sede = await this.buscarOFallar(tx, id);
      // Idempotente: si ya está en ese estado, no tocamos nada
      if (sede.activa === activa) {
        return sede;
      }

      // Regla 3: solo al DESACTIVAR
      if (!activa) {
        if (sede.esPrincipal) {
          throw new ConflictException('No se puede desactivar la sede principal; marque otra como principal primero');
        }
        const empleadosActivos = await tx.empleado.count({ where: { sedeId: id, activo: true } });
        if (empleadosActivos > 0) {
          throw new ConflictException(
            `La sede tiene ${empleadosActivos} empleado(s) activo(s); trasládelos antes de desactivarla`,
          );
        }
      }

      return tx.sede.update({ where: { id }, data: { activa } });
    });
  }

  // ---------- ayudantes privados ----------

  private async buscarOFallar(tx: Prisma.TransactionClient, id: string) {
    const sede = await tx.sede.findUnique({ where: { id } });
    if (!sede) {
      throw new NotFoundException('Sede no encontrada');
    }
    return sede;
  }

  // Regla 4: convierte el UNIQUE de la BD (P2002) en un 409 entendible
  private async conNombreUnico<T>(operacion: () => Promise<T>): Promise<T> {
    try {
      return await operacion();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Ya existe una sede con ese nombre en la empresa');
      }
      throw error;
    }
  }
}
