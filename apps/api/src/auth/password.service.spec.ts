// archivo: apps/api/src/auth/password.service.spec.ts
import { beforeEach, describe, expect, it } from 'vitest';
import { PasswordService } from './password.service.js';

describe('PasswordService', () => {
  let service: PasswordService;
  const CLAVE = 'una-clave-larga-de-prueba';

  beforeEach(() => {
    service = new PasswordService();
  });

  it('genera un hash argon2id que no contiene la clave', async () => {
    const hash = await service.hashear(CLAVE);

    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(hash).not.toContain(CLAVE);
  });

  it('la misma clave produce hashes distintos (sal aleatoria)', async () => {
    const hash1 = await service.hashear(CLAVE);
    const hash2 = await service.hashear(CLAVE);

    expect(hash1).not.toBe(hash2);
  });

  it('verifica la clave correcta y rechaza la incorrecta', async () => {
    const hash = await service.hashear(CLAVE);

    expect(await service.verificar(hash, CLAVE)).toBe(true);
    expect(await service.verificar(hash, 'otra-clave-distinta')).toBe(false);
  });

  it('devuelve false con un hash dañado en vez de lanzar error', async () => {
    expect(await service.verificar('basura', CLAVE)).toBe(false);
  });
});