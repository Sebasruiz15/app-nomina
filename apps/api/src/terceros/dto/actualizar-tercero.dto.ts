// archivo: apps/api/src/terceros/dto/actualizar-tercero.dto.ts
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { trim } from '../../common/transformers/trim.transformer.js';

// "Si viene, se valida" (a diferencia de IsOptional, NO deja pasar null)
const siViene = () => ValidateIf((_o, valor) => valor !== undefined);

/**
 * PATCH: solo llegan los campos que cambian.
 * tipoPersona, tipoDocumento y numeroDocumento NO existen aquí a propósito:
 * son la identidad del tercero. El ValidationPipe rechaza si los envían.
 */
export class ActualizarTerceroDto {
  /**
   * Dígito de verificación del NIT (solo persona jurídica). Se puede cambiar, no borrar.
   * @example "4"
   */
  @siViene() @Matches(/^[0-9]$/, { message: 'digitoVerificacion debe ser un dígito' })
  digitoVerificacion?: string;

  /**
   * Razón social (persona jurídica). Se puede cambiar, no borrar.
   * @example EPS Prueba SAS
   */
  @siViene() @trim() @IsString() @IsNotEmpty() @MaxLength(200)
  razonSocial?: string;

  /**
   * Primer nombre (persona natural). Se puede cambiar, no borrar.
   * @example Ana
   */
  @siViene() @trim() @IsString() @IsNotEmpty() @MaxLength(60)
  primerNombre?: string;

  /**
   * Primer apellido (persona natural). Se puede cambiar, no borrar.
   * @example Gomez
   */
  @siViene() @trim() @IsString() @IsNotEmpty() @MaxLength(60)
  primerApellido?: string;

  /**
   * Otros nombres. Enviar null para borrarlo.
   * @example María
   */
  @IsOptional() @trim() @IsString() @MaxLength(60)
  otrosNombres?: string | null;

  /**
   * Segundo apellido. Enviar null para borrarlo.
   * @example Pérez
   */
  @IsOptional() @trim() @IsString() @MaxLength(60)
  segundoApellido?: string | null;

  /**
   * Correo electrónico. Enviar null para borrarlo.
   * @example ana.gomez@correo.com
   */
  @IsOptional() @trim() @IsEmail() @MaxLength(254)
  email?: string | null;

  /**
   * Teléfono: de 7 a 20 caracteres, solo dígitos, + y espacios. Enviar null para borrarlo.
   * @example "+57 3001234567"
   */
  @IsOptional() @trim() @Matches(/^[0-9+ ]{7,20}$/, { message: 'telefono inválido' })
  telefono?: string | null;

  /**
   * Dirección. Enviar null para borrarla.
   * @example Calle 10 # 20-30
   */
  @IsOptional() @trim() @IsString() @MaxLength(200)
  direccion?: string | null;

  /**
   * Código DANE del municipio (5 dígitos). Enviar null para borrarlo.
   * @example "05001"
   */
  @IsOptional() @Matches(/^[0-9]{5}$/, { message: 'municipioCodigo debe ser código DANE de 5 dígitos' })
  municipioCodigo?: string | null;
}