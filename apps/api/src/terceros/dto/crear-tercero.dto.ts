// archivo: apps/api/src/terceros/dto/crear-tercero.dto.ts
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
import { trim } from '../../common/transformers/trim.transformer.js';
import { TipoDocumento, TipoPersona } from '../../generated/prisma/enums.js';

export class CrearTerceroDto {
  /**
   * NATURAL (persona) o JURIDICA (empresa). Define qué campos son obligatorios.
   * @example NATURAL
   */
  @IsEnum(TipoPersona)
  tipoPersona!: TipoPersona;

  /**
   * Tipo de documento de identidad
   * @example CC
   */
  @IsEnum(TipoDocumento)
  tipoDocumento!: TipoDocumento;

  /**
   * Número de documento sin puntos ni dígito de verificación (3 a 20 letras o números)
   * @example "1020304050"
   */
  @trim()
  @Matches(/^[A-Za-z0-9]{3,20}$/, { message: 'numeroDocumento inválido' })
  numeroDocumento!: string;

  /**
   * Dígito de verificación. OBLIGATORIO si tipoDocumento es NIT.
   * @example "4"
   */
  @ValidateIf((o: CrearTerceroDto) => o.tipoDocumento === TipoDocumento.NIT)
  @Matches(/^[0-9]$/, { message: 'digitoVerificacion debe ser un dígito' })
  digitoVerificacion?: string;

  /**
   * Razón social. OBLIGATORIA si tipoPersona es JURIDICA.
   * @example Empresa SAS
   */
  @ValidateIf((o: CrearTerceroDto) => o.tipoPersona === TipoPersona.JURIDICA)
  @trim() @IsString() @IsNotEmpty() @MaxLength(200)
  razonSocial?: string;

  /**
   * Primer nombre. OBLIGATORIO si tipoPersona es NATURAL.
   * @example Ana
   */
  @ValidateIf((o: CrearTerceroDto) => o.tipoPersona === TipoPersona.NATURAL)
  @trim() @IsString() @IsNotEmpty() @MaxLength(60)
  primerNombre?: string;

  /**
   * Otros nombres
   * @example María
   */
  @IsOptional() @trim() @IsString() @MaxLength(60)
  otrosNombres?: string;

  /**
   * Primer apellido. OBLIGATORIO si tipoPersona es NATURAL.
   * @example Gomez
   */
  @ValidateIf((o: CrearTerceroDto) => o.tipoPersona === TipoPersona.NATURAL)
  @trim() @IsString() @IsNotEmpty() @MaxLength(60)
  primerApellido?: string;

  /**
   * Segundo apellido
   * @example Pérez
   */
  @IsOptional() @trim() @IsString() @MaxLength(60)
  segundoApellido?: string;

  /**
   * Correo electrónico
   * @example ana.gomez@correo.com
   */
  @IsOptional() @trim() @IsEmail() @MaxLength(254)
  email?: string;

  /**
   * Teléfono: de 7 a 20 caracteres, solo dígitos, + y espacios
   * @example "+57 3001234567"
   */
  @IsOptional() @trim() @Matches(/^[0-9+ ]{7,20}$/, { message: 'telefono inválido' })
  telefono?: string;

  /**
   * Dirección
   * @example Calle 10 # 20-30
   */
  @IsOptional() @trim() @IsString() @MaxLength(200)
  direccion?: string;

  /**
   * Código DANE del municipio (5 dígitos)
   * @example "05001"
   */
  @IsOptional() @Matches(/^[0-9]{5}$/, { message: 'municipioCodigo debe ser código DANE de 5 dígitos' })
  municipioCodigo?: string;
}