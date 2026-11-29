// archivo: apps/api/src/common/decorators/empresa-actual.decorator.spec.ts
import { describe, expect, it } from 'vitest';
import { UnauthorizedException } from '@nestjs/common';
import { resolverEmpresaId } from './empresa-actual.decorator.js';

const UUID = '59e3fe43-f09f-4b88-ac9c-421d2d99c4fc';

describe('resolverEmpresaId', () => {
  it('devuelve la empresa en development con UUID válido', () => {
    expect(resolverEmpresaId(UUID, 'development')).toBe(UUID);
  });

  it('en producción NUNCA acepta el header (seguridad)', () => {
    expect(() => resolverEmpresaId(UUID, 'production')).toThrow(UnauthorizedException);
  });

  it('si NODE_ENV no está definido, falla cerrado', () => {
    expect(() => resolverEmpresaId(UUID, undefined)).toThrow(UnauthorizedException);
  });

  it('rechaza si falta el header', () => {
    expect(() => resolverEmpresaId(undefined, 'development')).toThrow('Empresa no definida');
  });

  it('rechaza un header que no es UUID (evita inyección)', () => {
    expect(() => resolverEmpresaId("1' OR '1'='1", 'development')).toThrow('Empresa no definida');
  });
});