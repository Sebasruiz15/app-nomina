-- This is an empty migration.-- Máximo UNA sede principal por empresa.
-- Índice único PARCIAL: solo aplica a las filas con es_principal = true,
-- así que puede haber muchas sedes no principales.
CREATE UNIQUE INDEX "sedes_una_principal_por_empresa"
  ON "sedes" ("empresa_id")
  WHERE "es_principal" = true;