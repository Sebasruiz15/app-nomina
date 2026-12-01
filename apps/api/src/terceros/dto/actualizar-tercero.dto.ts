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
  // Obligatorios según el tipo: se pueden cambiar, pero no vaciar
  @siViene() @Matches(/^[0-9]$/, { message: 'digitoVerificacion debe ser un dígito' })
  digitoVerificacion?: string;

  @siViene() @trim() @IsString() @IsNotEmpty() @MaxLength(200)
  razonSocial?: string;

  @siViene() @trim() @IsString() @IsNotEmpty() @MaxLength(60)
  primerNombre?: string;

  @siViene() @trim() @IsString() @IsNotEmpty() @MaxLength(60)
  primerApellido?: string;

  // Opcionales: null = borrar el dato
  @IsOptional() @trim() @IsString() @MaxLength(60)
  otrosNombres?: string | null;

  @IsOptional() @trim() @IsString() @MaxLength(60)
  segundoApellido?: string | null;

  @IsOptional() @trim() @IsEmail() @MaxLength(254)
  email?: string | null;

  @IsOptional() @trim() @Matches(/^[0-9+ ]{7,20}$/, { message: 'telefono inválido' })
  telefono?: string | null;

  @IsOptional() @trim() @IsString() @MaxLength(200)
  direccion?: string | null;

  @IsOptional() @Matches(/^[0-9]{5}$/, { message: 'municipioCodigo debe ser código DANE de 5 dígitos' })
  municipioCodigo?: string | null;
}