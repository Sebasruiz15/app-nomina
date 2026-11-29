// archivo: apps/api/src/terceros/dto/crear-tercero.dto.ts
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { TipoDocumento, TipoPersona } from '../../generated/prisma/enums.js';

// Quita espacios al inicio y al final de los textos
const trim = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));

export class CrearTerceroDto {
  @IsEnum(TipoPersona)
  tipoPersona!: TipoPersona;

  @IsEnum(TipoDocumento)
  tipoDocumento!: TipoDocumento;

  @trim()
  @Matches(/^[A-Za-z0-9]{3,20}$/, { message: 'numeroDocumento inválido' })
  numeroDocumento!: string;

  // Obligatorio solo si es NIT
  @ValidateIf((o: CrearTerceroDto) => o.tipoDocumento === TipoDocumento.NIT)
  @Matches(/^[0-9]$/, { message: 'digitoVerificacion debe ser un dígito' })
  digitoVerificacion?: string;

  // Obligatoria solo si es persona jurídica
  @ValidateIf((o: CrearTerceroDto) => o.tipoPersona === TipoPersona.JURIDICA)
  @trim() @IsString() @IsNotEmpty() @MaxLength(200)
  razonSocial?: string;

  // Obligatorios solo si es persona natural
  @ValidateIf((o: CrearTerceroDto) => o.tipoPersona === TipoPersona.NATURAL)
  @trim() @IsString() @IsNotEmpty() @MaxLength(60)
  primerNombre?: string;

  @IsOptional() @trim() @IsString() @MaxLength(60)
  otrosNombres?: string;

  @ValidateIf((o: CrearTerceroDto) => o.tipoPersona === TipoPersona.NATURAL)
  @trim() @IsString() @IsNotEmpty() @MaxLength(60)
  primerApellido?: string;

  @IsOptional() @trim() @IsString() @MaxLength(60)
  segundoApellido?: string;

  @IsOptional() @trim() @IsEmail() @MaxLength(254)
  email?: string;

  @IsOptional() @trim() @Matches(/^[0-9+ ]{7,20}$/, { message: 'telefono inválido' })
  telefono?: string;

  @IsOptional() @trim() @IsString() @MaxLength(200)
  direccion?: string;

  @IsOptional() @Matches(/^[0-9]{5}$/, { message: 'municipioCodigo debe ser código DANE de 5 dígitos' })
  municipioCodigo?: string;
}