// archivo: apps/api/src/sedes/sedes.service.spec.ts
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SedesService } from './sedes.service.js';

const EMPRESA = '59e3fe43-f09f-4b88-ac9c-421d2d99c4fc';
const ID = '01a26a8d-6ab2-75da-9bd7-5c7a3daa0f43';

const sedeBase = {
  id: ID,
  empresaId: EMPRESA,
  nombre: 'Sede Norte',
  direccion: 'Carrera 45 # 10-20',
  municipioCodigo: '05001',
  cajaCompensacionCodigo: null,
  esPrincipal: false,
  activa: true,
};

const crearDto = { nombre: 'Sede Norte', direccion: 'Carrera 45 # 10-20', municipioCodigo: '05001' };

function errorP2002() {
  return new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
    code: 'P2002',
    clientVersion: 'test',
  });
}

describe('SedesService', () => {
  let tx: {
    sede: Record<'count' | 'updateMany' | 'create' | 'findUnique' | 'findMany' | 'update', ReturnType<typeof vi.fn>>;
    empleado: { count: ReturnType<typeof vi.fn> };
  };
  let service: SedesService;

  beforeEach(() => {
    tx = {
      sede: {
        count: vi.fn(),
        updateMany: vi.fn(),
        create: vi.fn((args) => ({ ...sedeBase, ...args.data })),
        findUnique: vi.fn(),
        findMany: vi.fn().mockResolvedValue([]),
        update: vi.fn((args) => ({ ...sedeBase, ...args.data })),
      },
      empleado: { count: vi.fn().mockResolvedValue(0) },
    };
    // withEmpresa falso: ejecuta la función con nuestro tx simulado
    const prisma = { withEmpresa: vi.fn((_empresaId, fn) => fn(tx)) };
    service = new SedesService(prisma as unknown as PrismaService);
  });

  describe('crear', () => {
    it('la primera sede de la empresa queda como principal automáticamente', async () => {
      tx.sede.count.mockResolvedValue(0);
      const sede = await service.crear(EMPRESA, crearDto);
      expect(sede.esPrincipal).toBe(true);
      expect(tx.sede.updateMany).not.toHaveBeenCalled();
    });

    it('si ya hay principal y no se pide, la nueva NO es principal', async () => {
      tx.sede.count.mockResolvedValue(1);
      const sede = await service.crear(EMPRESA, crearDto);
      expect(sede.esPrincipal).toBe(false);
      expect(tx.sede.updateMany).not.toHaveBeenCalled();
    });

    it('si se pide principal, primero quita la actual y después crea', async () => {
      tx.sede.count.mockResolvedValue(1);
      await service.crear(EMPRESA, { ...crearDto, esPrincipal: true });
      expect(tx.sede.updateMany).toHaveBeenCalledWith({
        where: { esPrincipal: true },
        data: { esPrincipal: false },
      });
      // El orden importa por el índice único parcial
      expect(tx.sede.updateMany.mock.invocationCallOrder[0]).toBeLessThan(
        tx.sede.create.mock.invocationCallOrder[0],
      );
    });

    it('nombre repetido (P2002) -> 409', async () => {
      tx.sede.count.mockResolvedValue(1);
      tx.sede.create.mockRejectedValue(errorP2002());
      await expect(service.crear(EMPRESA, crearDto)).rejects.toThrow(ConflictException);
    });
  });

  describe('listar', () => {
    it('nunca pide más de 100 registros', async () => {
      tx.sede.count.mockResolvedValue(0);
      const res = await service.listar(EMPRESA, 1, 1_000_000);
      expect(res.limite).toBe(100);
      expect(tx.sede.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 100, skip: 0 }));
    });
  });

  describe('actualizar', () => {
    it('body vacío -> 400', async () => {
      await expect(service.actualizar(EMPRESA, ID, {})).rejects.toThrow(BadRequestException);
    });

    it('sede inexistente -> 404', async () => {
      tx.sede.findUnique.mockResolvedValue(null);
      await expect(service.actualizar(EMPRESA, ID, { nombre: 'Otra' })).rejects.toThrow(NotFoundException);
    });

    it('nombre repetido (P2002) -> 409', async () => {
      tx.sede.findUnique.mockResolvedValue(sedeBase);
      tx.sede.update.mockRejectedValue(errorP2002());
      await expect(service.actualizar(EMPRESA, ID, { nombre: 'Sede Principal' })).rejects.toThrow(ConflictException);
    });
  });

  describe('marcarPrincipal', () => {
    it('sede inactiva -> 409', async () => {
      tx.sede.findUnique.mockResolvedValue({ ...sedeBase, activa: false });
      await expect(service.marcarPrincipal(EMPRESA, ID)).rejects.toThrow(ConflictException);
    });

    it('si ya es la principal, no modifica nada (idempotente)', async () => {
      tx.sede.findUnique.mockResolvedValue({ ...sedeBase, esPrincipal: true });
      await service.marcarPrincipal(EMPRESA, ID);
      expect(tx.sede.updateMany).not.toHaveBeenCalled();
      expect(tx.sede.update).not.toHaveBeenCalled();
    });

    it('intercambio: primero quita la actual, después marca la nueva', async () => {
      tx.sede.findUnique.mockResolvedValue(sedeBase);
      const sede = await service.marcarPrincipal(EMPRESA, ID);
      expect(sede.esPrincipal).toBe(true);
      expect(tx.sede.updateMany.mock.invocationCallOrder[0]).toBeLessThan(
        tx.sede.update.mock.invocationCallOrder[0],
      );
    });
  });

  describe('cambiarEstado', () => {
    it('sede inexistente -> 404', async () => {
      tx.sede.findUnique.mockResolvedValue(null);
      await expect(service.cambiarEstado(EMPRESA, ID, false)).rejects.toThrow(NotFoundException);
    });

    it('no deja desactivar la sede principal -> 409', async () => {
      tx.sede.findUnique.mockResolvedValue({ ...sedeBase, esPrincipal: true });
      await expect(service.cambiarEstado(EMPRESA, ID, false)).rejects.toThrow(ConflictException);
    });

    it('no deja desactivar una sede con empleados activos -> 409', async () => {
      tx.sede.findUnique.mockResolvedValue(sedeBase);
      tx.empleado.count.mockResolvedValue(3);
      await expect(service.cambiarEstado(EMPRESA, ID, false)).rejects.toThrow(/3 empleado/);
      expect(tx.sede.update).not.toHaveBeenCalled();
    });

    it('desactiva una sede no principal y sin empleados', async () => {
      tx.sede.findUnique.mockResolvedValue(sedeBase);
      const sede = await service.cambiarEstado(EMPRESA, ID, false);
      expect(sede.activa).toBe(false);
      expect(tx.empleado.count).toHaveBeenCalledWith({ where: { sedeId: ID, activo: true } });
    });

    it('si ya está en ese estado, no modifica nada (idempotente)', async () => {
      tx.sede.findUnique.mockResolvedValue({ ...sedeBase, activa: false });
      await service.cambiarEstado(EMPRESA, ID, false);
      expect(tx.sede.update).not.toHaveBeenCalled();
    });
  });
});