/*
  Warnings:

  - A unique constraint covering the columns `[empresa_id,id]` on the table `sedes` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[empresa_id,id]` on the table `terceros` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "tipo_contrato" AS ENUM ('INDEFINIDO', 'FIJO', 'OBRA_LABOR', 'APRENDIZAJE');

-- CreateTable
CREATE TABLE "empleados" (
    "id" UUID NOT NULL,
    "empresa_id" UUID NOT NULL,
    "tercero_id" UUID NOT NULL,
    "sede_id" UUID NOT NULL,
    "cargo" VARCHAR(120) NOT NULL,
    "tipo_contrato" "tipo_contrato" NOT NULL,
    "fecha_ingreso" DATE NOT NULL,
    "fecha_retiro" DATE,
    "salario_basico" DECIMAL(14,2) NOT NULL,
    "salario_integral" BOOLEAN NOT NULL DEFAULT false,
    "nivel_riesgo_arl" SMALLINT NOT NULL,
    "eps_id" UUID NOT NULL,
    "afp_id" UUID NOT NULL,
    "fondo_cesantias_id" UUID NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "empleados_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "empleados_empresa_id_idx" ON "empleados"("empresa_id");

-- CreateIndex
CREATE INDEX "empleados_empresa_id_sede_id_idx" ON "empleados"("empresa_id", "sede_id");

-- CreateIndex
CREATE UNIQUE INDEX "empleados_empresa_id_tercero_id_key" ON "empleados"("empresa_id", "tercero_id");

-- CreateIndex
CREATE UNIQUE INDEX "sedes_empresa_id_id_key" ON "sedes"("empresa_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "terceros_empresa_id_id_key" ON "terceros"("empresa_id", "id");

-- AddForeignKey
ALTER TABLE "empleados" ADD CONSTRAINT "empleados_empresa_id_fkey" FOREIGN KEY ("empresa_id") REFERENCES "empresas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "empleados" ADD CONSTRAINT "empleados_empresa_id_sede_id_fkey" FOREIGN KEY ("empresa_id", "sede_id") REFERENCES "sedes"("empresa_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "empleados" ADD CONSTRAINT "empleados_empresa_id_tercero_id_fkey" FOREIGN KEY ("empresa_id", "tercero_id") REFERENCES "terceros"("empresa_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "empleados" ADD CONSTRAINT "empleados_empresa_id_eps_id_fkey" FOREIGN KEY ("empresa_id", "eps_id") REFERENCES "terceros"("empresa_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "empleados" ADD CONSTRAINT "empleados_empresa_id_afp_id_fkey" FOREIGN KEY ("empresa_id", "afp_id") REFERENCES "terceros"("empresa_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "empleados" ADD CONSTRAINT "empleados_empresa_id_fondo_cesantias_id_fkey" FOREIGN KEY ("empresa_id", "fondo_cesantias_id") REFERENCES "terceros"("empresa_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- ============================================================
-- Agregado a mano: reglas de negocio, permisos y RLS
-- ============================================================

-- Reglas de negocio (ojo: un NULL en un CHECK "pasa", por eso
-- fecha_retiro se trata explícitamente)
ALTER TABLE "empleados"
  ADD CONSTRAINT "empleados_nivel_riesgo_chk"
    CHECK ("nivel_riesgo_arl" BETWEEN 1 AND 5),
  ADD CONSTRAINT "empleados_salario_positivo_chk"
    CHECK ("salario_basico" > 0),
  ADD CONSTRAINT "empleados_fechas_chk"
    CHECK ("fecha_retiro" IS NULL OR "fecha_retiro" >= "fecha_ingreso"),
  ADD CONSTRAINT "empleados_cargo_no_vacio_chk"
    CHECK (btrim("cargo") <> ''),
  -- La persona no puede ser su propia EPS / AFP / fondo de cesantías
  ADD CONSTRAINT "empleados_entidades_distintas_chk"
    CHECK ("tercero_id" NOT IN ("eps_id", "afp_id", "fondo_cesantias_id"));

-- Permisos: la app lee, crea y edita; NUNCA borra (borrado lógico con "activo")
GRANT SELECT, INSERT, UPDATE ON "empleados" TO nomina_app;
REVOKE DELETE ON "empleados" FROM nomina_app;

-- RLS: cada empresa solo ve y escribe sus propios empleados
ALTER TABLE "empleados" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "empleados" FORCE ROW LEVEL SECURITY;

CREATE POLICY "empleados_aislamiento_empresa" ON "empleados"
  TO nomina_app
  USING ("empresa_id" = NULLIF(current_setting('app.empresa_id', true), '')::uuid)
  WITH CHECK ("empresa_id" = NULLIF(current_setting('app.empresa_id', true), '')::uuid);