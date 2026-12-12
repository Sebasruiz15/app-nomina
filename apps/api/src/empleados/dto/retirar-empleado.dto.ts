// archivo: apps/api/src/empleados/dto/retirar-empleado.dto.ts
import { IsEnum, Matches } from 'class-validator';
import { MotivoRetiro } from '../../generated/prisma/enums.js';

// Fecha sin hora: AAAA-MM-DD
const FECHA = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

// Retirar exige fecha y motivo juntos (igual que el CHECK de la base de datos)
export class RetirarEmpleadoDto {
  /**
   * Último día laborado, en formato AAAA-MM-DD. No puede ser anterior a la fecha de ingreso.
   * @example 2026-12-31
   */
  @Matches(FECHA, { message: 'fechaRetiro debe tener formato AAAA-MM-DD' })
  fechaRetiro!: string;

  /**
   * Motivo del retiro. Valores posibles: RENUNCIA, DESPIDO_JUSTA_CAUSA, DESPIDO_SIN_JUSTA_CAUSA,
   * FIN_TERMINO_FIJO, FIN_OBRA_LABOR, FIN_APRENDIZAJE, MUTUO_ACUERDO, PERIODO_PRUEBA,
   * PENSION, FALLECIMIENTO
   * @example RENUNCIA
   */
  @IsEnum(MotivoRetiro, {
    message: `motivoRetiro debe ser uno de: ${Object.values(MotivoRetiro).join(', ')}`,
  })
  motivoRetiro!: MotivoRetiro;
}