// archivo: apps/api/src/sedes/dto/actualizar-sede.dto.ts
import {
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
 * esPrincipal NO va aquí: se cambia con PATCH /sedes/:id/principal.
 * activa NO va aquí: se cambia con /desactivar y /reactivar.
 */
export class ActualizarSedeDto {
  /**
   * Nuevo nombre (único en la empresa). Se puede cambiar, no borrar.
   * @example Sede Norte
   */
  @siViene() @trim() @IsString() @IsNotEmpty() @MaxLength(120)
  nombre?: string;

  /**
   * Nueva dirección. Se puede cambiar, no borrar.
   * @example Carrera 45 # 10-20
   */
  @siViene() @trim() @IsString() @IsNotEmpty() @MaxLength(200)
  direccion?: string;

  /**
   * Código DANE del municipio (5 dígitos). Se puede cambiar, no borrar.
   * @example "05001"
   */
  @siViene() @Matches(/^[0-9]{5}$/, { message: 'municipioCodigo debe ser código DANE de 5 dígitos' })
  municipioCodigo?: string;

  /**
   * Código de la caja de compensación. Enviar null para borrarlo.
   * @example CCF04
   */
  @IsOptional() @trim() @IsString() @IsNotEmpty() @MaxLength(10)
  cajaCompensacionCodigo?: string | null;
}