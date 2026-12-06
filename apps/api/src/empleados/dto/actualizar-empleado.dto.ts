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
  @IsOptional() @IsUUID()
  sedeId?: string;

  @IsOptional() @trim() @IsString() @IsNotEmpty() @MaxLength(120)
  cargo?: string;

  @IsOptional() @IsEnum(TipoContrato)
  tipoContrato?: TipoContrato;

  @IsOptional() @Matches(FECHA, { message: 'fechaIngreso debe tener formato AAAA-MM-DD' })
  fechaIngreso?: string;

  @IsOptional()
  @Matches(DINERO, { message: 'salarioBasico debe ser un valor positivo con máximo 2 decimales, enviado como texto' })
  salarioBasico?: string;

  @IsOptional() @IsBoolean()
  salarioIntegral?: boolean;

  @IsOptional() @IsInt() @Min(1) @Max(5)
  nivelRiesgoArl?: number;

  @IsOptional() @IsUUID()
  epsId?: string;

  @IsOptional() @IsUUID()
  afpId?: string;

  @IsOptional() @IsUUID()
  fondoCesantiasId?: string;
}