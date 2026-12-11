// archivo: apps/api/src/empleados/empleados.service.spec.ts
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { EmpleadosService } from './empleados.service.js';
import type { CrearEmpleadoDto } from './dto/crear-empleado.dto.js';

const EMPRESA = '59e3fe43-f09f-4b88-ac9c-421d2d99c4fc';
const OTRA_EMPRESA = '11111111-1111-7111-8111-111111111111';
const ID = {
  persona: '01a227d1-dd87-710e-83cb-a098bf83de49',
  sede: '01a23eda-98db-79b9-b91f-f826a2f2e103',
  eps: '01a23ed4-e530-703d-8fbc-f7f6d0460a71',
  afp: '01a23ed4-e57b-77db-8256-8142ff7ec4f9',
  ces: '01a23ed4-e5c3-77a9-84f9-66589611353e',
};

const dtoValido = (): CrearEmpleadoDto => ({
  terceroId: ID.persona,
  sedeId: ID.sede,
  cargo: 'Auxiliar contable',
  tipoContrato: 'INDEFINIDO',
  fechaIngreso: '2026-12-01',
  salarioBasico: '1750905.00',
  nivelRiesgoArl: 1,
  epsId: ID.eps,
  afpId: ID.afp,
  fondoCesantiasId: ID.ces,
});

const juridica = (id: string, activo = true) => ({ id, tipoPersona: 'JURIDICA', activo });

describe('EmpleadosService', () => {
  let service: EmpleadosService;
  let prisma: { withEmpresa: ReturnType<typeof vi.fn> };
  let tx: any;

  beforeEach(() => {
    // Escenario feliz: todo existe, activo y del tipo correcto
    tx = {
      sede: { findUnique: vi.fn().mockResolvedValue({ id: ID.sede, empresaId: EMPRESA, activa: true }) },
      tercero: {
        findUnique: vi.fn().mockResolvedValue({ id: ID.persona, tipoPersona: 'NATURAL', activo: true }),
        findMany: vi.fn().mockResolvedValue([juridica(ID.eps), juridica(ID.afp), juridica(ID.ces)]),
      },
        empleado: {
        create: vi.fn(async ({ data }) => ({ id: 'nuevo', ...data })),
        findUnique: vi.fn(),
        update: vi.fn(async ({ data }) => ({ id: 'emp-1', ...data })),
      },
    };
    prisma = { withEmpresa: vi.fn(async (_e: string, fn: (t: any) => unknown) => fn(tx)) };
    service = new EmpleadosService(prisma as unknown as PrismaService);
  });

  describe('crear', () => {
    it('crea con fecha en UTC exacta y salarioIntegral=false por defecto', async () => {
      await service.crear(EMPRESA, dtoValido());
      const { data } = tx.empleado.create.mock.calls[0][0];
      expect(data.fechaIngreso.toISOString()).toBe('2026-12-01T00:00:00.000Z');
      expect(data.salarioBasico).toBe('1750905.00');
      expect(data.salarioIntegral).toBe(false);
      expect(data.empresaId).toBe(EMPRESA);
    });

    it('rechaza fecha imposible sin tocar la BD', async () => {
      await expect(service.crear(EMPRESA, { ...dtoValido(), fechaIngreso: '2026-02-31' }))
        .rejects.toThrow(BadRequestException);
      expect(prisma.withEmpresa).not.toHaveBeenCalled();
    });

    it('rechaza que la persona sea su propia EPS', async () => {
      await expect(service.crear(EMPRESA, { ...dtoValido(), epsId: ID.persona }))
        .rejects.toThrow(BadRequestException);
      expect(prisma.withEmpresa).not.toHaveBeenCalled();
    });

    it('rechaza sede inexistente', async () => {
      tx.sede.findUnique.mockResolvedValue(null);
      await expect(service.crear(EMPRESA, dtoValido())).rejects.toThrow(BadRequestException);
      expect(tx.empleado.create).not.toHaveBeenCalled();
    });

    it('rechaza sede inactiva', async () => {
      tx.sede.findUnique.mockResolvedValue({ id: ID.sede, empresaId: EMPRESA, activa: false });
      await expect(service.crear(EMPRESA, dtoValido())).rejects.toThrow(BadRequestException);
    });

    it('rechaza sede de otra empresa', async () => {
      tx.sede.findUnique.mockResolvedValue({ id: ID.sede, empresaId: OTRA_EMPRESA, activa: true });
      await expect(service.crear(EMPRESA, dtoValido())).rejects.toThrow(BadRequestException);
      expect(tx.empleado.create).not.toHaveBeenCalled();
    });

    it('rechaza que la persona sea jurídica', async () => {
      tx.tercero.findUnique.mockResolvedValue({ id: ID.persona, tipoPersona: 'JURIDICA', activo: true });
      await expect(service.crear(EMPRESA, dtoValido())).rejects.toThrow(/persona natural/);
    });

    it('rechaza persona inactiva', async () => {
      tx.tercero.findUnique.mockResolvedValue({ id: ID.persona, tipoPersona: 'NATURAL', activo: false });
      await expect(service.crear(EMPRESA, dtoValido())).rejects.toThrow(BadRequestException);
    });

    it('rechaza EPS que es persona natural', async () => {
      tx.tercero.findMany.mockResolvedValue([
        { id: ID.eps, tipoPersona: 'NATURAL', activo: true },
        juridica(ID.afp),
        juridica(ID.ces),
      ]);
      await expect(service.crear(EMPRESA, dtoValido())).rejects.toThrow(/epsId/);
      expect(tx.empleado.create).not.toHaveBeenCalled();
    });

    it('rechaza fondo de cesantías inactivo', async () => {
      tx.tercero.findMany.mockResolvedValue([juridica(ID.eps), juridica(ID.afp), juridica(ID.ces, false)]);
      await expect(service.crear(EMPRESA, dtoValido())).rejects.toThrow(/fondoCesantiasId/);
    });

    it('rechaza AFP que no existe (o es de otra empresa)', async () => {
      tx.tercero.findMany.mockResolvedValue([juridica(ID.eps), juridica(ID.ces)]);
      await expect(service.crear(EMPRESA, dtoValido())).rejects.toThrow(/afpId/);
    });

    it('convierte P2002 (persona con contrato) en 409', async () => {
      tx.empleado.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('unique', { code: 'P2002', clientVersion: 'test' }),
      );
      await expect(service.crear(EMPRESA, dtoValido())).rejects.toThrow(ConflictException);
    });
  });
    describe('actualizar', () => {
    const EMP_ID = '01a23edb-1e9e-77de-a2c4-b3a10f7f78ce';

    beforeEach(() => {
      // Por defecto: el empleado existe y está activo
      tx.empleado.findUnique.mockResolvedValue({ id: EMP_ID, terceroId: ID.persona, activo: true });
    });

    it('lanza 404 si el empleado no existe', async () => {
      tx.empleado.findUnique.mockResolvedValue(null);
      await expect(service.actualizar(EMPRESA, EMP_ID, { cargo: 'Contador' }))
        .rejects.toThrow(NotFoundException);
      expect(tx.empleado.update).not.toHaveBeenCalled();
    });

    it('lanza 409 si el empleado está retirado', async () => {
      tx.empleado.findUnique.mockResolvedValue({ id: EMP_ID, terceroId: ID.persona, activo: false });
      await expect(service.actualizar(EMPRESA, EMP_ID, { cargo: 'Contador' }))
        .rejects.toThrow(ConflictException);
      expect(tx.empleado.update).not.toHaveBeenCalled();
    });

    it('actualiza el salario y solo envía lo que cambió', async () => {
      await service.actualizar(EMPRESA, EMP_ID, { salarioBasico: '2000000.00' });
      const { data } = tx.empleado.update.mock.calls[0][0];
      expect(data.salarioBasico).toBe('2000000.00');
      expect(data.cargo).toBeUndefined();
    });

    it('rechaza sede inactiva', async () => {
      tx.sede.findUnique.mockResolvedValue({ id: ID.sede, empresaId: EMPRESA, activa: false });
      await expect(service.actualizar(EMPRESA, EMP_ID, { sedeId: ID.sede }))
        .rejects.toThrow(BadRequestException);
      expect(tx.empleado.update).not.toHaveBeenCalled();
    });

    it('rechaza EPS inexistente', async () => {
      tx.tercero.findMany.mockResolvedValue([]);
      await expect(service.actualizar(EMPRESA, EMP_ID, { epsId: ID.eps }))
        .rejects.toThrow(/epsId/);
    });
  });
    describe('retirar', () => {
    const EMP_ID = '01a23edb-1e9e-77de-a2c4-b3a10f7f78ce';
    const retiroValido = () => ({ fechaRetiro: '2026-12-31', motivoRetiro: 'RENUNCIA' as const });

    beforeEach(() => {
      // Por defecto: activo, ingresó el 1 de diciembre
      tx.empleado.findUnique.mockResolvedValue({
        id: EMP_ID,
        activo: true,
        fechaIngreso: new Date('2026-12-01T00:00:00.000Z'),
      });
    });

    it('lanza 404 si el empleado no existe', async () => {
      tx.empleado.findUnique.mockResolvedValue(null);
      await expect(service.retirar(EMPRESA, EMP_ID, retiroValido()))
        .rejects.toThrow(NotFoundException);
      expect(tx.empleado.update).not.toHaveBeenCalled();
    });

    it('lanza 409 si ya estaba retirado', async () => {
      tx.empleado.findUnique.mockResolvedValue({
        id: EMP_ID,
        activo: false,
        fechaIngreso: new Date('2026-12-01T00:00:00.000Z'),
      });
      await expect(service.retirar(EMPRESA, EMP_ID, retiroValido()))
        .rejects.toThrow(ConflictException);
      expect(tx.empleado.update).not.toHaveBeenCalled();
    });

    it('rechaza fecha de retiro anterior al ingreso', async () => {
      await expect(service.retirar(EMPRESA, EMP_ID, { ...retiroValido(), fechaRetiro: '2026-11-30' }))
        .rejects.toThrow(BadRequestException);
      expect(tx.empleado.update).not.toHaveBeenCalled();
    });

    it('retira: activo=false, fecha en UTC exacta y motivo', async () => {
      await service.retirar(EMPRESA, EMP_ID, retiroValido());
      const { data } = tx.empleado.update.mock.calls[0][0];
      expect(data.activo).toBe(false);
      expect(data.fechaRetiro.toISOString()).toBe('2026-12-31T00:00:00.000Z');
      expect(data.motivoRetiro).toBe('RENUNCIA');
    });
  });

  describe('obtenerPorId', () => {
    it('lanza 404 si no existe (o es de otra empresa)', async () => {
      tx.empleado.findUnique.mockResolvedValue(null);
      await expect(service.obtenerPorId(EMPRESA, ID.persona)).rejects.toThrow(NotFoundException);
    });
  });
});
