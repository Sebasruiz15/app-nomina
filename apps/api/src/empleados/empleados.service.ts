// archivo: apps/api/src/empleados/empleados.service.ts
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CrearEmpleadoDto } from './dto/crear-empleado.dto.js';

const LIMITE_MAXIMO = 100;

// Datos básicos de la persona y la sede para mostrar en listados
const RESUMEN = {
  tercero: {
    select: {
      tipoDocumento: true,
      numeroDocumento: true,
      primerNombre: true,
      otrosNombres: true,
      primerApellido: true,
      segundoApellido: true,
    },
  },
  sede: { select: { id: true, nombre: true } },
} satisfies Prisma.EmpleadoInclude;

const ENTIDAD = { select: { id: true, razonSocial: true, numeroDocumento: true } };

@Injectable()
export class EmpleadosService {
  constructor(private readonly prisma: PrismaService) {}

  async crear(empresaId: string, dto: CrearEmpleadoDto) {
    const fechaIngreso = this.aFecha(dto.fechaIngreso, 'fechaIngreso');

    if ([dto.epsId, dto.afpId, dto.fondoCesantiasId].includes(dto.terceroId)) {
      throw new BadRequestException('La persona no puede ser su propia EPS, AFP o fondo de cesantías');
    }

    try {
      return await this.prisma.withEmpresa(empresaId, async (tx) => {
        await this.validarReferencias(tx, empresaId, dto);

        return tx.empleado.create({
          data: {
            empresaId,
            terceroId: dto.terceroId,
            sedeId: dto.sedeId,
            cargo: dto.cargo,
            tipoContrato: dto.tipoContrato,
            fechaIngreso,
            salarioBasico: dto.salarioBasico, // texto -> Decimal exacto
            salarioIntegral: dto.salarioIntegral ?? false,
            nivelRiesgoArl: dto.nivelRiesgoArl,
            epsId: dto.epsId,
            afpId: dto.afpId,
            fondoCesantiasId: dto.fondoCesantiasId,
          },
          include: RESUMEN,
        });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Esta persona ya tiene un contrato en la empresa');
      }
      throw error;
    }
  }

  async listar(empresaId: string, pagina = 1, limite = 20) {
    const take = Math.min(Math.max(limite, 1), LIMITE_MAXIMO);
    const skip = (Math.max(pagina, 1) - 1) * take;

    return this.prisma.withEmpresa(empresaId, async (tx) => {
      const [datos, total] = await Promise.all([
        tx.empleado.findMany({
          where: { activo: true },
          orderBy: { createdAt: 'desc' },
          include: RESUMEN,
          take,
          skip,
        }),
        tx.empleado.count({ where: { activo: true } }),
      ]);
      return { datos, total, pagina: Math.max(pagina, 1), limite: take };
    });
  }

  async obtenerPorId(empresaId: string, id: string) {
    // RLS: si es de otra empresa, para Postgres "no existe" -> 404
    const empleado = await this.prisma.withEmpresa(empresaId, (tx) =>
      tx.empleado.findUnique({
        where: { id },
        include: { ...RESUMEN, eps: ENTIDAD, afp: ENTIDAD, fondoCesantias: ENTIDAD },
      }),
    );
    if (!empleado) {
      throw new NotFoundException('Empleado no encontrado');
    }
    return empleado;
  }

  // ---------- reglas privadas ----------

  // Convierte "AAAA-MM-DD" a Date en UTC y rechaza fechas imposibles (ej. 2026-02-31)
  private aFecha(texto: string, campo: string): Date {
    const fecha = new Date(`${texto}T00:00:00Z`);
    if (Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== texto) {
      throw new BadRequestException(`${campo} no es una fecha válida`);
    }
    return fecha;
  }

  private async validarReferencias(
    tx: Prisma.TransactionClient,
    empresaId: string,
    dto: CrearEmpleadoDto,
  ) {
    const sede = await tx.sede.findUnique({ where: { id: dto.sedeId } });
    if (!sede || sede.empresaId !== empresaId || !sede.activa) {
      throw new BadRequestException('La sede no existe o está inactiva');
    }

    const persona = await tx.tercero.findUnique({ where: { id: dto.terceroId } });
    if (!persona || !persona.activo || persona.tipoPersona !== 'NATURAL') {
      throw new BadRequestException('terceroId debe ser una persona natural activa');
    }

    const entidades = await tx.tercero.findMany({
      where: { id: { in: [dto.epsId, dto.afpId, dto.fondoCesantiasId] } },
    });
    const porId = new Map(entidades.map((t) => [t.id, t]));

    for (const [campo, id] of [
      ['epsId', dto.epsId],
      ['afpId', dto.afpId],
      ['fondoCesantiasId', dto.fondoCesantiasId],
    ] as const) {
      const t = porId.get(id);
      if (!t || !t.activo || t.tipoPersona !== 'JURIDICA') {
        throw new BadRequestException(`${campo} debe ser una entidad (persona jurídica) activa`);
      }
    }
  }
}