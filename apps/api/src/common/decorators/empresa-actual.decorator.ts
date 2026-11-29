// archivo: apps/api/src/common/decorators/empresa-actual.decorator.ts
import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { isUUID } from 'class-validator';
import type { Request } from 'express';

/**
 * Lógica pura: decide la empresa a partir del header y el entorno.
 * TEMPORAL (sin login): solo en development se acepta el header X-Empresa-Id.
 * Cuando exista la sesión, se cambia SOLO este archivo.
 */
export function resolverEmpresaId(
  header: string | undefined,
  nodeEnv: string | undefined,
): string {
  if (nodeEnv !== 'development') {
    throw new UnauthorizedException('Sesión requerida');
  }
  if (!header || !isUUID(header)) {
    throw new UnauthorizedException('Empresa no definida');
  }
  return header;
}

export const EmpresaActual = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<Request>();
    return resolverEmpresaId(request.header('x-empresa-id'), process.env.NODE_ENV);
  },
);

