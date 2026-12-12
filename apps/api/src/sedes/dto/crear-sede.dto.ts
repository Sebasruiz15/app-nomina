// archivo: apps/api/src/sedes/dto/crear-sede.dto.ts
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { trim } from '../../common/transformers/trim.transformer.js';

// empresaId NO va aquí: sale del decorador, nunca del cliente.
// activa NO va aquí: toda sede nace activa.
export class CrearSedeDto {
  /**
   * Nombre de la sede, único dentro de la empresa
   * @example Sede Norte
   */
  @trim() @IsString() @IsNotEmpty() @MaxLength(120)
  nombre!: string;

  /**
   * Dirección de la sede
   * @example Carrera 45 # 10-20
   */
  @trim() @IsString() @IsNotEmpty() @MaxLength(200)
  direccion!: string;

  /**
   * Código DANE del municipio (5 dígitos)
   * @example "05001"
   */
  @Matches(/^[0-9]{5}$/, { message: 'municipioCodigo debe ser código DANE de 5 dígitos' })
  municipioCodigo!: string;

  /**
   * Código de la caja de compensación familiar de la sede
   * @example CCF04
   */
  @IsOptional() @trim() @IsString() @IsNotEmpty() @MaxLength(10)
  cajaCompensacionCodigo?: string;

  /**
   * Marca la sede como principal. Si la empresa ya tiene una principal, esa deja de serlo.
   * @example false
   */
  @IsOptional() @IsBoolean()
  esPrincipal?: boolean;
}