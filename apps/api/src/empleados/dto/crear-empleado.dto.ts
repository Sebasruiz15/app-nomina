// archivo: apps/api/src/empleados/dto/crear-empleado.dto.ts
import { Transform } from 'class-transformer';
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
import { TipoContrato } from '../../generated/prisma/enums.js';

const trim = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));

const FECHA = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const DINERO = /^\d{1,12}(\.\d{1,2})?$/;

export class CrearEmpleadoDto {
  /** Tercero (persona natural) que será el empleado */
  @IsUUID()
  terceroId!: string;

  /** Sede donde trabaja (define la caja de compensación) */
  @IsUUID()
  sedeId!: string;

  /**
   * Cargo del empleado
   * @example 'Auxiliar contable'
   */
  @trim() @IsString() @IsNotEmpty() @MaxLength(120)
  cargo!: string;

  /** Tipo de contrato laboral */
  @IsEnum(TipoContrato)
  tipoContrato!: TipoContrato;

  /**
   * Fecha de ingreso en formato AAAA-MM-DD
   * @example '2026-12-01'
   */
  @Matches(FECHA, { message: 'fechaIngreso debe tener formato AAAA-MM-DD' })
  fechaIngreso!: string;

  /**
   * Salario básico mensual en pesos, como TEXTO para no perder precisión (máx. 2 decimales)
   * @example '1750905.00'
   */
  @Matches(DINERO, { message: 'salarioBasico debe ser un valor positivo con maximo 2 decimales, enviado como texto' })
  salarioBasico!: string;

  /**
   * Salario integral. Si no se envía, es false
   * @example false
   */
  @IsOptional() @IsBoolean()
  salarioIntegral?: boolean;

  /**
   * Nivel de riesgo ARL (1 a 5)
   * @example 1
   */
  @IsInt() @Min(1) @Max(5)
  nivelRiesgoArl!: number;

  /** EPS del empleado (tercero jurídico) */
  @IsUUID()
  epsId!: string;

  /** Fondo de pensiones (tercero jurídico) */
  @IsUUID()
  afpId!: string;

  /** Fondo de cesantías (tercero jurídico) */
  @IsUUID()
  fondoCesantiasId!: string;
}