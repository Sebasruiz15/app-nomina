// archivo: apps/api/src/empleados/empleados.service.ts
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ActualizarEmpleadoDto } from './dto/actualizar-empleado.dto.js';
import { RetirarEmpleadoDto } from './dto/retirar-empleado.dto.js';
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

type CampoEntidad = 'epsId' | 'afpId' | 'fondoCesantiasId';

@Injectable()
export class EmpleadosService {
  constructor(private readonly prisma: PrismaService) {}

  async crear(empresaId: string, dto: CrearEmpleadoDto) {
    const fechaIngreso = this.aFecha(dto.fechaIngreso, 'fechaIngreso');
    this.validarNoEsSuPropiaEntidad(dto.terceroId, dto);

    try {
      return await this.prisma.withEmpresa(empresaId, async (tx) => {
        await this.validarSede(tx, empresaId, dto.sedeId);
        await this.validarPersona(tx, dto.terceroId);
        await this.validarEntidades(tx, dto);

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

  async actualizar(empresaId: string, id: string, dto: ActualizarEmpleadoDto) {
    const fechaIngreso =
      dto.fechaIngreso !== undefined ? this.aFecha(dto.fechaIngreso, 'fechaIngreso') : undefined;

    return this.prisma.withEmpresa(empresaId, async (tx) => {
      const actual = await tx.empleado.findUnique({ where: { id } });
      if (!actual) {
        throw new NotFoundException('Empleado no encontrado');
      }
      if (!actual.activo) {
        throw new ConflictException('No se puede editar un empleado retirado');
      }

      // La persona no puede quedar como su propia entidad (se compara con la guardada)
      this.validarNoEsSuPropiaEntidad(actual.terceroId, dto);

      if (dto.sedeId !== undefined) {
        await this.validarSede(tx, empresaId, dto.sedeId);
      }
      await this.validarEntidades(tx, dto);

      // Prisma ignora los campos undefined: solo se actualiza lo que llegó
      return tx.empleado.update({
        where: { id },
        data: {
          sedeId: dto.sedeId,
          cargo: dto.cargo,
          tipoContrato: dto.tipoContrato,
          fechaIngreso,
          salarioBasico: dto.salarioBasico,
          salarioIntegral: dto.salarioIntegral,
          nivelRiesgoArl: dto.nivelRiesgoArl,
          epsId: dto.epsId,
          afpId: dto.afpId,
          fondoCesantiasId: dto.fondoCesantiasId,
        },
        include: RESUMEN,
      });
    });
  }

    async retirar(empresaId: string, id: string, dto: RetirarEmpleadoDto) {
    const fechaRetiro = this.aFecha(dto.fechaRetiro, 'fechaRetiro');

    return this.prisma.withEmpresa(empresaId, async (tx) => {
      const actual = await tx.empleado.findUnique({ where: { id } });
      if (!actual) {
        throw new NotFoundException('Empleado no encontrado');
      }
      if (!actual.activo) {
        throw new ConflictException('El empleado ya está retirado');
      }
      if (fechaRetiro.getTime() < actual.fechaIngreso.getTime()) {
        throw new BadRequestException('fechaRetiro no puede ser anterior a la fecha de ingreso');
      }

      // Fecha, motivo e inactivo en un solo update: nunca queda a medias
      return tx.empleado.update({
        where: { id },
        data: {
          fechaRetiro,
          motivoRetiro: dto.motivoRetiro,
          activo: false,
        },
        include: RESUMEN,
      });
    });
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

  private validarNoEsSuPropiaEntidad(
    terceroId: string,
    entidades: Partial<Record<CampoEntidad, string>>,
  ) {
    if ([entidades.epsId, entidades.afpId, entidades.fondoCesantiasId].includes(terceroId)) {
      throw new BadRequestException('La persona no puede ser su propia EPS, AFP o fondo de cesantías');
    }
  }

  private async validarSede(tx: Prisma.TransactionClient, empresaId: string, sedeId: string) {
    const sede = await tx.sede.findUnique({ where: { id: sedeId } });
    if (!sede || sede.empresaId !== empresaId || !sede.activa) {
      throw new BadRequestException('La sede no existe o está inactiva');
    }
  }

  private async validarPersona(tx: Prisma.TransactionClient, terceroId: string) {
    const persona = await tx.tercero.findUnique({ where: { id: terceroId } });
    if (!persona || !persona.activo || persona.tipoPersona !== 'NATURAL') {
      throw new BadRequestException('terceroId debe ser una persona natural activa');
    }
  }

  // Valida solo las entidades que vienen (en crear, las tres; en actualizar, las que cambian)
  private async validarEntidades(
    tx: Prisma.TransactionClient,
    entidades: Partial<Record<CampoEntidad, string>>,
  ) {
    const pedidas = (['epsId', 'afpId', 'fondoCesantiasId'] as const)
      .filter((campo) => entidades[campo] !== undefined)
      .map((campo) => [campo, entidades[campo] as string] as const);

    if (pedidas.length === 0) return;

    const encontradas = await tx.tercero.findMany({
      where: { id: { in: pedidas.map(([, id]) => id) } },
    });
    const porId = new Map(encontradas.map((t) => [t.id, t]));

    for (const [campo, id] of pedidas) {
      const t = porId.get(id);
      if (!t || !t.activo || t.tipoPersona !== 'JURIDICA') {
        throw new BadRequestException(`${campo} debe ser una entidad (persona jurídica) activa`);
      }
    }
  }
}