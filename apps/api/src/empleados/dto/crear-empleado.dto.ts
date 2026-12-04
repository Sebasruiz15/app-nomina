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
  @IsUUID()
  terceroId!: string;

  @IsUUID()
  sedeId!: string;

  @trim() @IsString() @IsNotEmpty() @MaxLength(120)
  cargo!: string;

  @IsEnum(TipoContrato)
  tipoContrato!: TipoContrato;

  @Matches(FECHA, { message: 'fechaIngreso debe tener formato AAAA-MM-DD' })
  fechaIngreso!: string;

  @Matches(DINERO, { message: 'salarioBasico debe ser un valor positivo con maximo 2 decimales, enviado como texto' })
  salarioBasico!: string;

  @IsOptional() @IsBoolean()
  salarioIntegral?: boolean;

  @IsInt() @Min(1) @Max(5)
  nivelRiesgoArl!: number;

  @IsUUID()
  epsId!: string;

  @IsUUID()
  afpId!: string;

  @IsUUID()
  fondoCesantiasId!: string;
}
