// archivo: apps/api/src/empleados/dto/actualizar-empleado.dto.ts
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { trim } from '../../common/transformers/trim.transformer.js';
import { TipoContrato } from '../../generated/prisma/enums.js';

// Fecha sin hora: AAAA-MM-DD
const FECHA = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
// Dinero como texto: hasta 12 enteros y máximo 2 decimales
const DINERO = /^\d{1,12}(\.\d{1,2})?$/;

// Todos opcionales: se manda solo lo que cambia.
// NO incluye terceroId (la persona no cambia) ni fechaRetiro/activo (eso es "retirar").
export class ActualizarEmpleadoDto {
  /**
   * Nueva sede donde trabaja el empleado
   * @example 01a23eda-98db-79b9-b91f-f826a2f2e103
   */
  @IsOptional() @IsUUID()
  sedeId?: string;

  /**
   * Nuevo cargo (máximo 120 caracteres)
   * @example Auxiliar contable
   */
  @IsOptional() @trim() @IsString() @IsNotEmpty() @MaxLength(120)
  cargo?: string;

  /**
   * Tipo de contrato
   */
  @IsOptional() @IsEnum(TipoContrato)
  tipoContrato?: TipoContrato;

  /**
   * Fecha de ingreso en formato AAAA-MM-DD
   * @example 2026-01-15
   */
  @IsOptional() @Matches(FECHA, { message: 'fechaIngreso debe tener formato AAAA-MM-DD' })
  fechaIngreso?: string;

  /**
   * Salario básico mensual en pesos, enviado como TEXTO para no perder precisión
   * @example "1750905.00"
   */
  @IsOptional()
  @Matches(DINERO, { message: 'salarioBasico debe ser un valor positivo con máximo 2 decimales, enviado como texto' })
  salarioBasico?: string;

  /**
   * Indica si el salario es integral
   * @example false
   */
  @IsOptional() @IsBoolean()
  salarioIntegral?: boolean;

  /**
   * Nivel de riesgo ARL (1 a 5)
   * @example 1
   */
  @IsOptional() @IsInt() @Min(1) @Max(5)
  nivelRiesgoArl?: number;

  /**
   * Tercero (persona jurídica) que es la EPS del empleado
   * @example 01a23ed4-e530-703d-8fbc-f7f6d0460a71
   */
  @IsOptional() @IsUUID()
  epsId?: string;

  /**
   * Tercero (persona jurídica) que es el fondo de pensiones (AFP)
   * @example 01a23ed4-e57b-77db-8256-8142ff7ec4f9
   */
  @IsOptional() @IsUUID()
  afpId?: string;

  /**
   * Tercero (persona jurídica) que es el fondo de cesantías
   * @example 01a23ed4-e5c3-77a9-84f9-66589611353e
   */
  @IsOptional() @IsUUID()
  fondoCesantiasId?: string;
}