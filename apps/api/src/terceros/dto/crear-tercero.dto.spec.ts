// archivo: apps/api/src/terceros/dto/crear-tercero.dto.spec.ts
import { describe, expect, it } from 'vitest';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CrearTerceroDto } from './crear-tercero.dto.js';

// Ayudante: valida un objeto y devuelve los nombres de los campos con error
async function camposConError(datos: Record<string, unknown>): Promise<string[]> {
  const dto = plainToInstance(CrearTerceroDto, datos);
  const errores = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
  return errores.map((e) => e.property).sort();
}

const naturalValida = {
  tipoPersona: 'NATURAL',
  tipoDocumento: 'CC',
  numeroDocumento: '1020304050',
  primerNombre: 'Ana',
  primerApellido: 'Gomez',
};

const juridicaValida = {
  tipoPersona: 'JURIDICA',
  tipoDocumento: 'NIT',
  numeroDocumento: '800197268',
  digitoVerificacion: '4',
  razonSocial: 'Empresa SAS',
};

describe('CrearTerceroDto', () => {
  it('acepta una persona natural válida', async () => {
    expect(await camposConError(naturalValida)).toEqual([]);
  });

  it('acepta una persona jurídica válida', async () => {
    expect(await camposConError(juridicaValida)).toEqual([]);
  });

  it('exige dígito de verificación si es NIT', async () => {
    const { digitoVerificacion, ...sinDv } = juridicaValida;
    expect(await camposConError(sinDv)).toEqual(['digitoVerificacion']);
  });

  it('exige razón social si es jurídica', async () => {
    expect(await camposConError({ ...juridicaValida, razonSocial: '   ' })).toEqual(['razonSocial']);
  });

  it('exige nombre y apellido si es natural', async () => {
    expect(
      await camposConError({ ...naturalValida, primerNombre: undefined, primerApellido: undefined }),
    ).toEqual(['primerApellido', 'primerNombre']);
  });

  it('rechaza tipos de documento que no existen', async () => {
    expect(await camposConError({ ...naturalValida, tipoDocumento: 'C.C.' })).toEqual(['tipoDocumento']);
  });

  it('rechaza un empresaId enviado por el cliente', async () => {
    const errores = await camposConError({ ...naturalValida, empresaId: 'otra-empresa' });
    expect(errores).toEqual(['empresaId']);
  });

  it('rechaza municipio que no sea DANE de 5 dígitos', async () => {
    expect(await camposConError({ ...naturalValida, municipioCodigo: '123' })).toEqual(['municipioCodigo']);
  });
});