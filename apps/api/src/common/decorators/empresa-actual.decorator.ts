// archivo: apps/api/src/common/decorators/empresa-actual.decorator.ts
import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { isUUID } from 'class-validator';
import type { Request } from 'express';

/**
 * Devuelve el id de la empresa con la que trabaja la petición.
 *
 * TEMPORAL (sin login): solo en development se lee el header X-Empresa-Id.
 * Cuando exista la sesión, ESTE es el único archivo que se cambia:
 * la empresa saldrá de la sesión del usuario autenticado.
 */
export const EmpresaActual = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    if (process.env.NODE_ENV !== 'development') {
      // En producción nunca confiamos en lo que manda el cliente.
      throw new UnauthorizedException('Sesión requerida');
    }

    const request = ctx.switchToHttp().getRequest<Request>();
    const empresaId = request.header('x-empresa-id');

    if (!empresaId || !isUUID(empresaId)) {
      throw new UnauthorizedException('Empresa no definida');
    }

    return empresaId;
  },
);