// archivo: apps/api/src/auth/token.service.ts
import { Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';

export interface TokenGenerado {
  /** Va en el enlace del correo. Nunca se guarda. */
  token: string;
  /** SHA-256 en hex (64 caracteres). Es lo único que se guarda en la BD. */
  hash: string;
}

@Injectable()
export class TokenService {
  private static readonly BYTES = 32; // 256 bits

  generar(): TokenGenerado {
    const token = randomBytes(TokenService.BYTES).toString('base64url');
    return { token, hash: this.hashear(token) };
  }

  hashear(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}