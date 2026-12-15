// archivo: apps/api/src/auth/password.service.ts
import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';

/**
 * Único lugar de la app que toca contraseñas.
 * En la BD solo se guarda el hash argon2id, nunca la clave.
 */
@Injectable()
export class PasswordService {
  /** Convierte la clave en un hash argon2id (con su propia sal aleatoria). */
  async hashear(clave: string): Promise<string> {
    return argon2.hash(clave, { type: argon2.argon2id });
  }

  /** true si la clave coincide con el hash. Orden: primero el hash, luego la clave. */
  async verificar(hash: string, clave: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, clave);
    } catch {
      // Hash dañado o con formato inválido: se trata como clave incorrecta
      return false;
    }
  }
}