// archivo: apps/api/src/terceros/terceros.service.spec.ts
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TercerosService } from './terceros.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

const EMPRESA_ID = '59e3fe43-f09f-4b88-ac9c-421d2d99c4fc';
const TERCERO_ID = '01938a5e-0000-7000-8000-000000000001';

// Datos "guardados" de ejemplo
const natural = {
  id: TERCERO_ID,
  tipoPersona: 'NATURAL',
  tipoDocumento: 'CC',
  numeroDocumento: '1020304050',
  primerNombre: 'Ana',
  activo: true,
};
const juridica = {
  id: TERCERO_ID,
  tipoPersona: 'JURIDICA',
  tipoDocumento: 'NIT',
  numeroDocumento: '800197268',
  razonSocial: 'Empresa SAS',
  activo: true,
};

describe('TercerosService', () => {
  let service: TercerosService;
  let tx: { tercero: { findUnique: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn> } };
  let prisma: { withEmpresa: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    // tx falso: cada test decide qué devuelve findUnique
    tx = {
      tercero: {
        findUnique: vi.fn(),
        update: vi.fn(async ({ data }) => ({ ...natural, ...data })),
      },
    };
    // withEmpresa falso: ejecuta la función con nuestro tx
    prisma = {
      withEmpresa: vi.fn(async (_empresaId: string, fn: (t: typeof tx) => unknown) => fn(tx)),
    };
    service = new TercerosService(prisma as unknown as PrismaService);
  });

  describe('actualizar', () => {
    it('rechaza un body vacío sin tocar la BD', async () => {
      await expect(service.actualizar(EMPRESA_ID, TERCERO_ID, {})).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.withEmpresa).not.toHaveBeenCalled();
    });

    it('lanza 404 si el tercero no existe (o es de otra empresa)', async () => {
      tx.tercero.findUnique.mockResolvedValue(null);
      await expect(
        service.actualizar(EMPRESA_ID, TERCERO_ID, { primerNombre: 'Ana María' }),
      ).rejects.toThrow(NotFoundException);
      expect(tx.tercero.update).not.toHaveBeenCalled();
    });

    it('actualiza un campo válido y usa la empresa correcta', async () => {
      tx.tercero.findUnique.mockResolvedValue(natural);
      const r = await service.actualizar(EMPRESA_ID, TERCERO_ID, { primerNombre: 'Ana María' });
      expect(r.primerNombre).toBe('Ana María');
      expect(prisma.withEmpresa).toHaveBeenCalledWith(EMPRESA_ID, expect.any(Function));
      expect(tx.tercero.update).toHaveBeenCalledWith({
        where: { id: TERCERO_ID },
        data: { primerNombre: 'Ana María' },
      });
    });

    it('rechaza razonSocial en persona natural', async () => {
      tx.tercero.findUnique.mockResolvedValue(natural);
      await expect(
        service.actualizar(EMPRESA_ID, TERCERO_ID, { razonSocial: 'X SAS' }),
      ).rejects.toThrow(BadRequestException);
      expect(tx.tercero.update).not.toHaveBeenCalled();
    });

    it('rechaza nombres en persona jurídica', async () => {
      tx.tercero.findUnique.mockResolvedValue(juridica);
      await expect(
        service.actualizar(EMPRESA_ID, TERCERO_ID, { primerApellido: 'Gómez' }),
      ).rejects.toThrow(BadRequestException);
      expect(tx.tercero.update).not.toHaveBeenCalled();
    });

    it('rechaza digitoVerificacion si el documento no es NIT', async () => {
      tx.tercero.findUnique.mockResolvedValue(natural);
      await expect(
        service.actualizar(EMPRESA_ID, TERCERO_ID, { digitoVerificacion: 4 } as never),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('cambiarEstado', () => {
    it('lanza 404 si el tercero no existe', async () => {
      tx.tercero.findUnique.mockResolvedValue(null);
      await expect(service.cambiarEstado(EMPRESA_ID, TERCERO_ID, false)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('desactiva un tercero activo', async () => {
      tx.tercero.findUnique.mockResolvedValue(natural);
      const r = await service.cambiarEstado(EMPRESA_ID, TERCERO_ID, false);
      expect(r.activo).toBe(false);
      expect(tx.tercero.update).toHaveBeenCalledWith({
        where: { id: TERCERO_ID },
        data: { activo: false },
      });
    });

    it('es idempotente: si ya está en ese estado no hace update', async () => {
      tx.tercero.findUnique.mockResolvedValue({ ...natural, activo: false });
      const r = await service.cambiarEstado(EMPRESA_ID, TERCERO_ID, false);
      expect(r.activo).toBe(false);
      expect(tx.tercero.update).not.toHaveBeenCalled();
    });
  });
});