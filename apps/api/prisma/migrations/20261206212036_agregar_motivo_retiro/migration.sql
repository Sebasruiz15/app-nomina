-- CreateEnum
CREATE TYPE "motivo_retiro" AS ENUM ('RENUNCIA', 'DESPIDO_JUSTA_CAUSA', 'DESPIDO_SIN_JUSTA_CAUSA', 'FIN_TERMINO_FIJO', 'FIN_OBRA_LABOR', 'FIN_APRENDIZAJE', 'MUTUO_ACUERDO', 'PERIODO_PRUEBA', 'PENSION', 'FALLECIMIENTO');

-- AlterTable
ALTER TABLE "empleados" ADD COLUMN     "motivo_retiro" "motivo_retiro";

-- Fecha de retiro y motivo van siempre juntos (los dos o ninguno)
ALTER TABLE "empleados"
  ADD CONSTRAINT "empleados_retiro_completo_chk"
  CHECK ((fecha_retiro IS NULL) = (motivo_retiro IS NULL));

-- Un empleado inactivo debe tener fecha de retiro
ALTER TABLE "empleados"
  ADD CONSTRAINT "empleados_inactivo_con_retiro_chk"
  CHECK (activo OR fecha_retiro IS NOT NULL);