// archivo: apps/api/src/empleados/dto/retirar-empleado.dto.ts
import { IsEnum, Matches } from 'class-validator';
import { MotivoRetiro } from '../../generated/prisma/enums.js';

// Fecha sin hora: AAAA-MM-DD
const FECHA = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

// Retirar exige fecha y motivo juntos (igual que el CHECK de la base de datos)
export class RetirarEmpleadoDto {
  @Matches(FECHA, { message: 'fechaRetiro debe tener formato AAAA-MM-DD' })
  fechaRetiro!: string;

  @IsEnum(MotivoRetiro, {
    message: `motivoRetiro debe ser uno de: ${Object.values(MotivoRetiro).join(', ')}`,
  })
  motivoRetiro!: MotivoRetiro;
}